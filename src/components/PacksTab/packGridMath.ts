/** Size of the sticker tiles when a whole pack (30 places) should fit without scrolling. */

/** WhatsApp allows at most 30 stickers per pack. */
export const PACK_PLACES = 30;
/** Below this tile side the grid scrolls instead (phones, small split-screen windows). */
export const MIN_FIT_TILE = 64;

export interface FitGrid {
  columns: number;
  tile: number;
}

/**
 * Columns and tile side at which `count` square tiles fill a `width` × `height` area best
 * without scrolling; null when they would get smaller than MIN_FIT_TILE.
 */
export function fitGrid(width: number, height: number, gap: number, count = PACK_PLACES): FitGrid | null {
  let best: FitGrid | null = null;
  for (let columns = 3; columns <= 12; columns++) {
    const rows = Math.ceil(count / columns);
    const tile = Math.floor(Math.min((width - gap * (columns - 1)) / columns, (height - gap * (rows - 1)) / rows));
    if (!best || tile > best.tile) best = { columns, tile };
  }
  return best && best.tile >= MIN_FIT_TILE ? best : null;
}

/** Phone pack grid: columns a pinch can choose, and where it starts. */
export const PACK_COLUMNS = { min: 3, max: 6, start: 4 } as const;
/** Pinch scale (relative to the last step) that moves the grid one column. */
export const PACK_PINCH_STEP = 1.25;

/**
 * Columns after a pinch that has grown to `scale` since the last step: spreading the fingers
 * (bigger stickers) takes a column away, pinching adds one, within PACK_COLUMNS.
 */
export function pinchColumns(columns: number, scale: number): number {
  if (scale >= PACK_PINCH_STEP) return Math.max(PACK_COLUMNS.min, columns - 1);
  if (scale <= 1 / PACK_PINCH_STEP) return Math.min(PACK_COLUMNS.max, columns + 1);
  return columns;
}

/** Phone pack grid: tile side for `columns` across a screen of `width` (Space.lg padding, `gap` between). */
export function phoneTile(width: number, columns: number, pad: number, gap: number): number {
  return Math.floor((width - pad * 2 - gap * (columns - 1)) / columns);
}

/** True when the last row of the pack grid has a free place, which the "Mülleimer" tile then fills. */
export function hasFreePlace(packs: number, columns: number): boolean {
  return packs % columns !== 0;
}
