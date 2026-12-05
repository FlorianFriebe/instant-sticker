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

/** Size ratio of a tile with `to` columns against one with `from` columns. */
export function zoomRatio(from: number, to: number): number {
  'worklet';
  return tileSizeFor(to) / tileSizeFor(from);
}

/**
 * How far a pinch at `scale` has gone from the `from` grid to the `to` grid (0..1):
 * at 1 the fingers have scaled the tiles to exactly the new size.
 */
export function zoomProgress(scale: number, from: number, to: number): number {
  'worklet';
  if (!(scale > 0) || from === to) return 0;
  const p = Math.log(scale) / Math.log(zoomRatio(from, to));
  return Math.min(1, Math.max(0, p));
}

/** What a pinch from `from` to `to` columns shows and where the new grid lands. */
export interface ZoomPlan {
  from: number;
  to: number;
  /** Screen y (inside the list) of the first visible row: both grids are pinned there. */
  anchorY: number;
  /** First tile of the new grid's first visible row, and how many tiles fill the view. */
  startIndex: number;
  count: number;
  /** Scroll offset of the new list, so its first visible row sits at anchorY. */
  offsetAfter: number;
}

/** Plan for a pinch, like a phone gallery: the first visible row stays where it is. */
export function zoomPlan(
  from: number,
  to: number,
  scrollY: number,
  gridTop: number,
  viewHeight: number,
  total: number
): ZoomPlan {
  const pitchFrom = tileSizeFor(from) + TILE_GAP;
  const pitchTo = tileSizeFor(to) + TILE_GAP;
  const row = Math.max(0, Math.floor((scrollY - gridTop) / pitchFrom));
  const anchorY = gridTop + row * pitchFrom - scrollY;
  const first = Math.max(0, Math.min(total - 1, row * from));
  const newRow = Math.floor(first / to);
  const startIndex = newRow * to;
  const rows = Math.ceil((viewHeight - anchorY) / pitchTo) + 1;
  return {
    from,
    to,
    anchorY,
    startIndex,
    count: Math.max(0, Math.min(total - startIndex, rows * to)),
    offsetAfter: Math.max(0, Math.round(gridTop + newRow * pitchTo - anchorY)),
  };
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
