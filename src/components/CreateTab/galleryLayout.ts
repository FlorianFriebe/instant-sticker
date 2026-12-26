/** Gallery grid constants: filters, page size, gaps, columns and tile size. */
import { GridLayout, Space } from '../../theme';
import type { GalleryFilter } from '../../types';

export const FILTERS: { id: GalleryFilter; label: string }[] = [
  { id: 'all', label: 'Alle' },
  { id: 'screenshots', label: 'Screenshots' },
  { id: 'animated', label: 'Videos & GIFs' },
  { id: 'favorites', label: 'Favoriten' },
];

/** Items per gallery page: the most the native query returns, so a fast fling rarely waits for the next page. */
export const PAGE_SIZE = 120;
export const TILE_GAP = GridLayout.gap;
/** Horizontal side inset of full-width grids, shared with Android `GalleryLayoutMath.EDGE_INSET_DP`. */
export const GRID_EDGE_INSET = GridLayout.edgeInset;
/** Base corner radius of gallery grid tiles, skeletons and zoom morph. */
export const GALLERY_TILE_RADIUS = GridLayout.radius;
/** Columns of the gallery grid on a phone; a pinch changes them between MIN and MAX. */
export const GALLERY_COLUMNS = 3;
/** App value that keeps the chosen number of columns (phone). */
export const GALLERY_COLUMNS_KEY = 'galleryColumns';

/** Column range, start value and saved value of the grid for one window shape. */
export interface GalleryGrid {
  /** Width of the grid view (the window). */
  width: number;
  min: number;
  max: number;
  /** Start value before the first pinch. */
  initial: number;
  /** App value that keeps the chosen columns for this shape. */
  key: string;
}

/** Window wider than this counts as a tablet (or unfolded foldable, or a wide split-screen window). */
export const WIDE_WINDOW = 600;

/**
 * The grid for a window: phones 2–6 columns (start 3). Wide windows: across 4–12 (start 7),
 * upright 3–8 (start 4); both start at about the same tile size (170–180 dp on a tablet).
 */
export function galleryGridFor(width: number, height: number): GalleryGrid {
  if (width < WIDE_WINDOW) return { width, min: 2, max: 6, initial: GALLERY_COLUMNS, key: GALLERY_COLUMNS_KEY };
  if (width >= height) return { width, min: 4, max: 12, initial: 7, key: `${GALLERY_COLUMNS_KEY}.quer` };
  return { width, min: 3, max: 8, initial: 4, key: `${GALLERY_COLUMNS_KEY}.hoch` };
}

/** Side of one tile when a grid `width` wide has `columns` columns. */
export function tileSizeFor(columns: number, width: number): number {
  'worklet';
  return Math.floor((width - GRID_EDGE_INSET * 2 - TILE_GAP * (columns - 1)) / columns);
}

/** Columns of a grid `width` wide whose tiles come closest to `tile` (within min..max). */
export function columnsForTile(tile: number, width: number, min: number, max: number): number {
  const n = Math.round((width - GRID_EDGE_INSET * 2 + TILE_GAP) / (tile + TILE_GAP));
  return Math.min(max, Math.max(min, n));
}

/**
 * The list gives each column an equal cell. With the list inset by GRID_INSET on both sides and
 * CELL_PAD inside each cell, every tile is tileSizeFor(columns) wide and starts at
 * GRID_EDGE_INSET + col × (tile + gap), the same as a grid with gaps.
 */
export const GRID_INSET = GRID_EDGE_INSET - TILE_GAP / 2;
export const CELL_PAD = TILE_GAP / 2;

/** Saved column count, or the grid's start value for anything unreadable. */
export function parseColumns(value: string | null, grid: Pick<GalleryGrid, 'min' | 'max' | 'initial'>): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= grid.min && n <= grid.max ? n : grid.initial;
}

/** Rows of loading placeholders needed to fill `availableHeight` without over-rendering off-screen. */
export function skeletonRowsFor(tileSize: number, availableHeight: number): number {
  if (tileSize <= 0 || availableHeight <= 0) return 5;
  return Math.min(14, Math.max(4, Math.ceil(availableHeight / (tileSize + TILE_GAP))));
}

/** New-captures card: 5 columns on a phone, up to 10 in wide windows; at most 2 rows until expanded. */
export const INBOX_GAP = Space.xs + 2;
const INBOX_INSET = Space.lg * 2 + Space.md * 2;

/** Columns of the new-captures card for a window `width` wide. */
export function inboxColumnsFor(width: number): number {
  return Math.min(10, Math.max(5, Math.round((width - INBOX_INSET) / 110)));
}

/** Tile side of the new-captures card. */
export function inboxTileSize(width: number, columns: number): number {
  return Math.floor((width - INBOX_INSET - INBOX_GAP * (columns - 1)) / columns);
}

/** "m:ss", at least 0:01. */
export function formatDuration(ms: number): string {
  const totalSec = Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}
