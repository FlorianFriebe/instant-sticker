/**
 * "Auf ein Pack ziehen" (pure, tested): which packs can take the stickers, how many rows the dark
 * tray shows, its pages, and which tile or tray target lies under the finger.
 */
import type { StickerPackInfo } from '../../types';
import { PACK_MAX } from './format';

export interface MoveTarget {
  pack: StickerPackInfo;
  /** False: WhatsApp would not allow it (other kind, or no room); shown grey. */
  ok: boolean;
}

/** Every other pack; `ok` when it has the same kind and room for all moving stickers. */
export function moveTargets(packs: StickerPackInfo[], from: StickerPackInfo, moving: number): MoveTarget[] {
  return packs
    .filter((p) => p.identifier !== from.identifier)
    .map((pack) => ({ pack, ok: pack.animated === from.animated && pack.realStickerCount + moving <= PACK_MAX }));
}

export const TRAY_ROWS = { min: 1, max: 3 } as const;

/**
 * Rows after dragging the tray's handle by `dy` (negative = up = more rows). It snaps to the
 * next row once the drag passes half a row; a fast flick moves exactly one step.
 */
export function snapTrayRows(start: number, dy: number, rowHeight: number, velocityY: number, fastVelocity: number): number {
  const clamp = (n: number) => Math.max(TRAY_ROWS.min, Math.min(TRAY_ROWS.max, n));
  if (Math.abs(velocityY) > fastVelocity) return clamp(start + (velocityY < 0 ? 1 : -1));
  return clamp(Math.round(start - dy / Math.max(1, rowHeight)));
}

/** Pages of the tray: "+ Neu" first, then the packs, `cols` × `rows` per page. */
export function trayPages(targets: number, cols: number, rows: number): number {
  return Math.max(1, Math.ceil((targets + 1) / Math.max(1, cols * rows)));
}

export interface TrayLayout {
  /** Window position of the first item's top left corner on page 0 (before scrolling). */
  left: number;
  top: number;
  /** Width of one page (the snap step). */
  pageWidth: number;
  cellWidth: number;
  cellHeight: number;
  cols: number;
  rows: number;
  /** Horizontal scroll of the pages. */
  scrollX: number;
}

/** Slot under a window point: 0 = "+ Neu", n = target n − 1; null outside every slot. */
export function traySlotAt(x: number, y: number, l: TrayLayout): number | null {
  const rx = x - l.left + l.scrollX;
  const ry = y - l.top;
  if (rx < 0 || ry < 0) return null;
  const page = Math.floor(rx / l.pageWidth);
  const col = Math.floor((rx - page * l.pageWidth) / l.cellWidth);
  const row = Math.floor(ry / l.cellHeight);
  if (col >= l.cols || row >= l.rows) return null;
  return page * l.cols * l.rows + row * l.cols + col;
}

/** Tile index under a point inside a wrapping grid of `columns` tiles of side `tile` with `gap`. */
export function gridIndexAt(x: number, y: number, columns: number, tile: number, gap: number): number | null {
  if (x < 0 || y < 0) return null;
  const step = tile + gap;
  const col = Math.floor(x / step);
  const row = Math.floor(y / step);
  if (col >= columns || x - col * step > tile || y - row * step > tile) return null;
  return row * columns + col;
}

