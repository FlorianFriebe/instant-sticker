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
