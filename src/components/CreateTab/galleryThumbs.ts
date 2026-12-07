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
