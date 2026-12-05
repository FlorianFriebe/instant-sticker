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

/** Where a pinch stands between two grids: `lo` is the grid nearer the start, `hi` the next one. */
export interface PinchSteps {
  lo: number;
  hi: number;
  /** 0 = exactly the `lo` grid, 1 = exactly the `hi` grid. */
  p: number;
}

/**
 * A pinch that started on a `from`-column grid and has scaled the tiles by `k`: which two
 * grids it is between and how far. Spreading the fingers wide goes through several grids
 * (3 → 2 …), pinching in goes the other way (3 → 4 → 5 …), within MIN..MAX columns.
 */
export function pinchSteps(k: number, from: number): PinchSteps {
  'worklet';
  const dir = k >= 1 ? -1 : 1;
  let n = from;
  for (;;) {
    const next = n + dir;
    if (next < MIN_GALLERY_COLUMNS || next > MAX_GALLERY_COLUMNS) return { lo: n, hi: n, p: 0 };
    const rn = zoomRatio(from, n);
    const rNext = zoomRatio(from, next);
    const before = dir < 0 ? k < rNext : k > rNext;
    if (before) {
      const p = Math.log(k / rn) / Math.log(rNext / rn);
      return { lo: n, hi: next, p: Math.min(1, Math.max(0, p)) };
    }
    n = next;
  }
}

/** What a pinch towards the `to` grid shows and where the new grid lands. */
export interface ZoomPlan {
  from: number;
  to: number;
  /** Screen y (inside the list) of the first drawn row of the new grid. */
  top: number;
  /** First tile drawn and how many: enough rows to fill the view even while scaled down. */
  startIndex: number;
  count: number;
  /** Scroll offset of the new list, so the photo under the fingers stays at their height. */
  offsetAfter: number;
}

/** The new grid is drawn this much beyond the view, as it can be shown scaled down by up to ~1.5. */
const COVER = 1.6;

/**
 * Plan for a pinch around the fingers at (`fx`, `fy`), like a phone gallery: the photo under
 * the fingers keeps its height on screen in the new grid (it moves into its new column).
 */
export function zoomPlan(
  from: number,
  to: number,
  fx: number,
  fy: number,
  scrollY: number,
  gridTop: number,
  viewHeight: number,
  total: number
): ZoomPlan {
  const pitchFrom = tileSizeFor(from) + TILE_GAP;
  const pitchTo = tileSizeFor(to) + TILE_GAP;
  const contentY = fy + scrollY - gridTop;
  const row = Math.max(0, Math.floor(contentY / pitchFrom));
  const v = Math.min(1, Math.max(0, (contentY - row * pitchFrom) / pitchFrom));
  const col = Math.min(from - 1, Math.max(0, Math.floor((fx - Space.lg) / pitchFrom)));
  const index = Math.max(0, Math.min(total - 1, row * from + col));
  const rowTo = Math.floor(index / to);
  // Fingers above the grid (on the header): the header stays where it is.
  const within = contentY < 0 ? contentY : (rowTo + v) * pitchTo;
  const offsetAfter = Math.max(0, Math.round(gridTop + within - fy));
  const yMin = fy - fy * COVER;
  const yMax = fy + (viewHeight - fy) * COVER;
  const firstRow = Math.max(0, Math.floor((yMin - gridTop + offsetAfter) / pitchTo));
  const lastRow = Math.ceil((yMax - gridTop + offsetAfter) / pitchTo);
  const startIndex = firstRow * to;
  return {
    from,
    to,
    top: gridTop + firstRow * pitchTo - offsetAfter,
    startIndex,
    count: Math.max(0, Math.min(total - startIndex, (lastRow - firstRow + 1) * to)),
    offsetAfter,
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
