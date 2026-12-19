import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { WaStickerBridge } from '../../native/waSticker';
import type { GalleryMediaItem } from '../../types';
import {
  createThumbStore,
  nextThumbBatch,
  normalizeThumbWindow,
  type ThumbStore,
  type ThumbWindow,
} from './galleryThumbs';

/** Small batches avoid 24-tile decode/mount spikes and pivot quickly to the current viewport while scrolling. */
const BATCH = 8;
/** How far past the screen thumbnails are loaded ahead (below) and kept ready (above). */
const AHEAD = 96;
const BEHIND = 48;

/** Yields one UI frame so consecutive thumbnail commits never starve scroll frames. */
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/**
 * Small tiles for the gallery grid: Android's own thumbnails, cached as files by the native side.
 * The photos on screen come first, then those just below and above; while the list flies past,
 * nothing is loaded for photos that are already gone. Returns id → file uri ("" = none, the tile
 * falls back to the photo); missing ids are still loading. The uris live in a `ThumbStore`, not in
 * state: a batch redraws only its own tiles (`useThumb`), never the list or the screen.
 */
export function useGalleryThumbs(items: GalleryMediaItem[], initialVisible = BATCH, paused = false) {
  const [store] = useState(createThumbStore);
  const asked = useRef(new Set<string>());
  const alive = useRef(true);
  const running = useRef(false);
  const pausedRef = useRef(paused);
  const initialSpan = Math.max(BATCH, initialVisible);
  const initialSpanRef = useRef(initialSpan);
  const view = useRef<ThumbWindow>({ first: 0, last: initialSpan - 1 });
  const headId = useRef<string | null>(items[0]?.id ?? null);
  const list = useRef(items);

  useEffect(() => {
    initialSpanRef.current = Math.max(BATCH, initialVisible);
  }, [initialVisible]);

  const pump = useCallback(async () => {
    if (running.current || pausedRef.current) return;
    running.current = true;
    try {
      while (alive.current && !pausedRef.current) {
        const batch = nextThumbBatch(list.current, asked.current, view.current, BATCH, AHEAD, BEHIND);
        if (batch.length === 0) return;
        batch.forEach((it) => asked.current.add(it.id));
        const uris = await WaStickerBridge.getGalleryThumbnails(batch.map((it) => it.uri)).catch(() =>
          batch.map(() => '')
        );
        if (!alive.current) return;
        store.set(batch.map((it, k) => [it.id, uris[k] ?? ''] as const));
        await nextFrame();
      }
    } finally {
      running.current = false;
    }
  }, [store]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    pausedRef.current = paused;
    if (!paused) void pump();
  }, [paused, pump]);

  useEffect(() => {
    list.current = items;
    const span = initialSpanRef.current;
    const nextHead = items[0]?.id ?? null;
    if (nextHead !== headId.current) {
      headId.current = nextHead;
      view.current = { first: 0, last: Math.max(0, Math.min(items.length - 1, span - 1)) };
    } else {
      view.current = normalizeThumbWindow(view.current, items.length, span);
    }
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

  return { thumbs: store, onVisible };
}

/** One tile's thumbnail from the store; redraws only that tile when it arrives. */
export function useThumb(store: ThumbStore, id: string): string | undefined {
  const subscribe = useCallback((listener: () => void) => store.subscribe(id, listener), [store, id]);
  return useSyncExternalStore(subscribe, () => store.get(id));
}
