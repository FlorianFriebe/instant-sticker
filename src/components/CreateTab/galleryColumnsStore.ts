/** In-memory cache of persisted gallery column counts so cold start and remounts use the saved grid immediately. */
import { WaStickerBridge } from '../../native/waSticker';
import { galleryGridFor, parseColumns } from './galleryLayout';

const cache = new Map<string, number>();
const inflight = new Map<string, Promise<number>>();

/** Returns the cached column count for `storageKey`, or undefined if not loaded yet. */
export function getCachedColumns(storageKey: string): number | undefined {
  return cache.get(storageKey);
}

/** Updates the cached column count for `storageKey` (e.g. after a pinch zoom). */
export function setCachedColumns(storageKey: string, columns: number): void {
  cache.set(storageKey, columns);
}

/** Loads and caches the saved column count for the given window dimensions and optional prefix. */
export function preloadGalleryColumns(width: number, height: number, storagePrefix = ''): Promise<number> {
  const grid = galleryGridFor(width, height);
  const storageKey = storagePrefix + grid.key;
  const hit = cache.get(storageKey);
  if (hit !== undefined) return Promise.resolve(hit);
  const pending = inflight.get(storageKey);
  if (pending) return pending;
  const req = WaStickerBridge.getAppValue(storageKey)
    .then((raw) => parseColumns(raw, grid))
    .catch(() => grid.initial)
    .then((parsed) => {
      cache.set(storageKey, parsed);
      inflight.delete(storageKey);
      return parsed;
    });
  inflight.set(storageKey, req);
  return req;
}

/** Clears the in-memory column cache (for tests). */
export function clearColumnsCache(): void {
  cache.clear();
  inflight.clear();
}
