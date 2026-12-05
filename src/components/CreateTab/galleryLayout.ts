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
/** Pinch this far (scale) to step one column: apart = bigger tiles, together = more per row. */
export const PINCH_STEP = 0.22;

/** Side of one tile when the grid has `columns` columns. */
export function tileSizeFor(columns: number): number {
  return Math.floor((SCREEN_W - Space.lg * 2 - TILE_GAP * (columns - 1)) / columns);
}
export const TILE_SIZE = tileSizeFor(GALLERY_COLUMNS);

/**
 * Columns after a pinch that reached `scale` (1 = where it started) from `start`:
 * one column fewer per PINCH_STEP apart, one more per step together, within the limits.
 */
export function columnsAfterPinch(start: number, scale: number): number {
  if (!(scale > 0)) return start;
  const steps = Math.trunc(Math.log(scale) / Math.log(1 + PINCH_STEP));
  return Math.min(MAX_GALLERY_COLUMNS, Math.max(MIN_GALLERY_COLUMNS, start - steps));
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
