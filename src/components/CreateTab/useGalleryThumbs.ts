import { useEffect, useRef, useState } from 'react';
import { WaStickerBridge } from '../../native/waSticker';
import type { GalleryMediaItem } from '../../types';
import { missingThumbs } from './galleryThumbs';

/** Thumbnails asked for in one go: small enough that the first screen fills quickly. */
const BATCH = 24;

/**
 * Small tiles for the gallery grid: Android's own thumbnails, cached as files by the native side.
 * Returns id → file uri ("" = none, the tile falls back to the photo); missing ids are still loading.
 */
export function useGalleryThumbs(items: GalleryMediaItem[]) {
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const asked = useRef(new Set<string>());
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    // Every item is asked for once; a new page only asks for its own items.
    const todo = missingThumbs(items, asked.current);
    todo.forEach((it) => asked.current.add(it.id));
    (async () => {
      for (let i = 0; i < todo.length && alive.current; i += BATCH) {
        const batch = todo.slice(i, i + BATCH);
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
    })();
  }, [items]);

  return thumbs;
}
