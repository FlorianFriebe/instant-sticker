import { Dimensions } from 'react-native';
import { Space } from '../../theme';
import type { GalleryFilter } from '../../types';

export const FILTERS: { id: GalleryFilter; label: string }[] = [
  { id: 'all', label: 'Alle' },
  { id: 'screenshots', label: 'Screens' },
  { id: 'animated', label: 'Videos & GIFs' },
  { id: 'favorites', label: 'Favoriten' },
];

export const PAGE_SIZE = 48;
const SCREEN_W = Dimensions.get('window').width;
export const TILE_GAP = Space.sm;
/** Columns of the gallery grid by default; a pinch changes them between MIN and MAX. */
export const GALLERY_COLUMNS = 3;
export const MIN_GALLERY_COLUMNS = 2;
export const MAX_GALLERY_COLUMNS = 6;
/** App value that keeps the chosen number of columns. */
export const GALLERY_COLUMNS_KEY = 'galleryColumns';
/** Side of one tile when the grid has `columns` columns. */
export function tileSizeFor(columns: number): number {
  'worklet';
  return Math.floor((SCREEN_W - Space.lg * 2 - TILE_GAP * (columns - 1)) / columns);
}
export const TILE_SIZE = tileSizeFor(GALLERY_COLUMNS);

/** How far the grid may be scaled live while pinching from `start` columns: [MAX columns, MIN columns]. */
export function pinchScaleLimits(start: number): [number, number] {
  'worklet';
  const base = tileSizeFor(start);
  return [tileSizeFor(MAX_GALLERY_COLUMNS) / base, tileSizeFor(MIN_GALLERY_COLUMNS) / base];
}

/**
 * Columns whose tile size is closest to the pinched size (tile of `start` times `scale`),
 * compared as ratios, so each step needs the same feel of pinch whatever the size.
 */
export function columnsAfterPinch(start: number, scale: number): number {
  'worklet';
  if (!(scale > 0)) return start;
  const wanted = tileSizeFor(start) * scale;
  let best = start;
  let bestDist = Infinity;
  for (let n = MIN_GALLERY_COLUMNS; n <= MAX_GALLERY_COLUMNS; n++) {
    const dist = Math.abs(Math.log(tileSizeFor(n) / wanted));
    if (dist < bestDist) {
      bestDist = dist;
      best = n;
    }
  }
  return best;
}

/**
 * Scroll offset after switching from `from` to `to` columns that keeps the tile which was at
 * screen y `focalY` (inside the list) at the same height. `gridTop` is the content y of the first row.
 */
export function scrollAfterColumns(
  from: number,
  to: number,
  scrollY: number,
  focalY: number,
  gridTop: number,
  count: number
): number {
  const pitchFrom = tileSizeFor(from) + TILE_GAP;
  const pitchTo = tileSizeFor(to) + TILE_GAP;
  const contentY = scrollY + focalY;
  if (contentY < gridTop || count === 0) return scrollY;
  const row = Math.floor((contentY - gridTop) / pitchFrom);
  const index = Math.min(count - 1, row * from);
  const screenY = gridTop + row * pitchFrom - scrollY;
  const newRow = Math.floor(index / to);
  return Math.max(0, Math.round(gridTop + newRow * pitchTo - screenY));
}

/** Saved column count, or the default for anything unreadable. */
export function parseColumns(value: string | null): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= MIN_GALLERY_COLUMNS && n <= MAX_GALLERY_COLUMNS ? n : GALLERY_COLUMNS;
}

/** New-captures card: 5 columns, at most 2 rows until expanded. */
export const INBOX_COLUMNS = 5;
export const INBOX_MAX_COLLAPSED = INBOX_COLUMNS * 2;
export const INBOX_GAP = Space.xs + 2;
export const INBOX_TILE_SIZE = Math.floor(
  (SCREEN_W - Space.lg * 2 - Space.md * 2 - INBOX_GAP * (INBOX_COLUMNS - 1)) / INBOX_COLUMNS
);

/** "m:ss", at least 0:01. */
export function formatDuration(ms: number): string {
  const totalSec = Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}
