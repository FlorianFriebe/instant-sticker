/** Favourite and recently used stickers, kept as app values and shared by every screen that shows them. */
import { useEffect, useSyncExternalStore } from 'react';
import { WaStickerBridge } from '../../native/waSticker';
import { parseKeys, pushRecent, stickerKey, toggleFavorites } from './allStickers';

export const FAVORITES_KEY = 'stickerFavorites';
export const RECENT_KEY = 'stickerRecent';

interface Marks {
  favorites: string[];
  recent: string[];
}

let marks: Marks = { favorites: [], recent: [] };
let loaded = false;
const listeners = new Set<() => void>();
const emit = (next: Marks) => {
  marks = next;
  for (const l of listeners) l();
};

function load(): void {
  if (loaded) return;
  loaded = true;
  Promise.all([WaStickerBridge.getAppValue(FAVORITES_KEY), WaStickerBridge.getAppValue(RECENT_KEY)])
    .then(([fav, rec]) => emit({ favorites: parseKeys(fav), recent: parseKeys(rec) }))
    .catch(() => undefined);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** Favourites: all given keys become favourites, or none when all already are. */
export function toggleFavoriteKeys(keys: string[]): void {
  const favorites = toggleFavorites(marks.favorites, keys);
  emit({ ...marks, favorites });
  WaStickerBridge.setAppValue(FAVORITES_KEY, JSON.stringify(favorites)).catch(() => undefined);
}

/** A sticker was opened large: it goes to the front of "Zuletzt". */
export function markStickerUsed(packId: string, fileName: string): void {
  load();
  const recent = pushRecent(marks.recent, stickerKey(packId, fileName));
  emit({ ...marks, recent });
  WaStickerBridge.setAppValue(RECENT_KEY, JSON.stringify(recent)).catch(() => undefined);
}

export function useStickerMarks(): Marks {
  useEffect(load, []);
  return useSyncExternalStore(subscribe, () => marks);
}
