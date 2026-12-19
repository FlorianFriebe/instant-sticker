/** Which gallery thumbnails to load next for the visible part of the grid, and which source a tile shows. */
import type { GalleryMediaItem } from '../../types';

/** Visible part of the grid: first and last item index on screen. */
export interface ThumbWindow {
  first: number;
  last: number;
}

/**
 * Next thumbnails to ask for: those on screen first, then the ones just below and above, nearest
 * first. Nothing far away, so fast scrolling never waits behind photos that already scrolled past.
 */
export function nextThumbBatch(
  items: readonly GalleryMediaItem[],
  asked: ReadonlySet<string>,
  view: ThumbWindow,
  size: number,
  ahead: number,
  behind: number
): GalleryMediaItem[] {
  const from = Math.max(0, view.first - behind);
  const to = Math.min(items.length - 1, view.last + ahead);
  const distance = (i: number) => (i < view.first ? view.first - i : i > view.last ? i - view.last : 0);
  const todo: number[] = [];
  for (let i = from; i <= to; i++) if (!asked.has(items[i]?.id ?? '')) todo.push(i);
  // Stable: equal distance keeps grid order, so a screen fills from the top.
  todo.sort((x, y) => distance(x) - distance(y) || x - y);
  return todo.slice(0, size).flatMap((i) => items[i] ?? []);
}

/**
 * What a tile shows: the thumbnail, the photo itself when Android had none (""),
 * or nothing yet (null) while the thumbnail is still loading.
 */
export function tileSource(item: GalleryMediaItem, thumb: string | undefined): string | null {
  if (thumb === undefined) return null;
  return thumb === '' ? item.uri : thumb;
}

/**
 * How a tile decodes its image. A thumbnail (320 px) is decoded once at its own size, so every
 * grid size and the zoom layer share the same decoded image; only a full photo (no thumbnail)
 * is decoded at tile size, which would otherwise cost a full-resolution decode.
 */
export function tileDecode(item: GalleryMediaItem, source: string): 'resize' | 'scale' {
  return source === item.uri ? 'resize' : 'scale';
}

/**
 * Loaded thumbnails, outside React state: each tile listens to its own id only, so a new batch
 * redraws just the tiles that got a thumbnail, never the whole list or the screen around it.
 */
export interface ThumbStore {
  /** File uri, "" when Android had none, undefined while it is still loading. */
  get: (id: string) => string | undefined;
  set: (entries: readonly (readonly [string, string])[]) => void;
  subscribe: (id: string, listener: () => void) => () => void;
}

export function createThumbStore(): ThumbStore {
  const uris = new Map<string, string>();
  const listeners = new Map<string, Set<() => void>>();
  return {
    get: (id) => uris.get(id),
    set: (entries) => {
      const changed: string[] = [];
      for (const [id, uri] of entries) {
        if (uris.get(id) === uri) continue;
        uris.set(id, uri);
        changed.push(id);
      }
      for (const id of changed) listeners.get(id)?.forEach((l) => l());
    },
    subscribe: (id, listener) => {
      let set = listeners.get(id);
      if (!set) {
        set = new Set();
        listeners.set(id, set);
      }
      set.add(listener);
      return () => {
        set.delete(listener);
        if (set.size === 0) listeners.delete(id);
      };
    },
  };
}

/** Clamps or resets the thumbnail viewport window when a list shrinks or switches filter. */
export function normalizeThumbWindow(view: ThumbWindow, itemCount: number, initialSize: number): ThumbWindow {
  const fallbackLast = Math.max(0, Math.min(itemCount - 1, Math.max(1, initialSize) - 1));
  if (itemCount <= 0) return { first: 0, last: Math.max(0, initialSize - 1) };
  if (view.first < 0 || view.last < view.first || view.first >= itemCount) {
    return { first: 0, last: fallbackLast };
  }
  return { first: view.first, last: Math.min(view.last, itemCount - 1) };
}

const MAX_DECODED_URIS = 600;
const decodedUris = new Set<string>();

/** True once `uri` has finished decoding in this session, so cache hits appear without a fade flash. */
export function isThumbDecoded(uri: string): boolean {
  return decodedUris.has(uri);
}

/** Marks `uri` as decoded, keeping the cache bounded. */
export function markThumbDecoded(uri: string): void {
  if (decodedUris.has(uri)) return;
  if (decodedUris.size >= MAX_DECODED_URIS) {
    const oldest = decodedUris.values().next().value;
    if (oldest !== undefined) decodedUris.delete(oldest);
  }
  decodedUris.add(uri);
}

/** Clears the decoded thumbnail cache (for tests). */
export function clearDecodedThumbCache(): void {
  decodedUris.clear();
}
