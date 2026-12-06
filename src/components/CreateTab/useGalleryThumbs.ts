import { useCallback, useEffect, useRef, useState } from 'react';
import { WaStickerBridge } from '../../native/waSticker';
import type { GalleryMediaItem } from '../../types';
import { nextThumbBatch, type ThumbWindow } from './galleryThumbs';

/** Thumbnails asked for in one go: small enough that the screen fills quickly. */
const BATCH = 24;
/** How far past the screen thumbnails are loaded ahead (below) and kept ready (above). */
const AHEAD = 72;
const BEHIND = 48;

/**
 * Small tiles for the gallery grid: Android's own thumbnails, cached as files by the native side.
 * The photos on screen come first, then those just below and above; while the list flies past,
 * nothing is loaded for photos that are already gone. Returns id → file uri ("" = none, the tile
 * falls back to the photo); missing ids are still loading.
 */
export function useGalleryThumbs(items: GalleryMediaItem[]) {
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const asked = useRef(new Set<string>());
  const alive = useRef(true);
  const running = useRef(false);
  const view = useRef<ThumbWindow>({ first: 0, last: BATCH - 1 });
  const list = useRef(items);

  const pump = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    try {
      while (alive.current) {
        const batch = nextThumbBatch(list.current, asked.current, view.current, BATCH, AHEAD, BEHIND);
        if (batch.length === 0) return;
        batch.forEach((it) => asked.current.add(it.id));
        const uris = await WaStickerBridge.getGalleryThumbnails(batch.map((it) => it.uri)).catch(() =>
          batch.map(() => '')
        );
        if (!alive.current) return;
        setThumbs((prev) => {
          const next = { ...prev };
          batch.forEach((it, k) => {
            next[it.id] = uris[k] ?? '';
          });
          return next;
        });
      }
    } finally {
      running.current = false;
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    list.current = items;
    void pump();
  }, [items, pump]);

  /** From the list: the part on screen moved, so load around it next. */
  const onVisible = useCallback(
    (first: number, last: number) => {
      if (last < first) return;
      view.current = { first, last };
      void pump();
    },
    [pump]
  );

  return { thumbs, onVisible };
}
