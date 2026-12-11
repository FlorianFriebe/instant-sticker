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

export interface TrayMetrics {
  cellWidth: number;
  cellHeight: number;
  mosaic: number;
  peek: number;
}

/** Cell and mosaic sizes for the dark "Auf ein Pack ziehen" tray (larger on tablets). */
export function trayMetrics(wide: boolean): TrayMetrics {
  return wide
    ? { cellWidth: 84, cellHeight: 100, mosaic: 62, peek: 32 }
    : { cellWidth: 60, cellHeight: 76, mosaic: 44, peek: 24 };
}

/**
 * Maximum rows the tray can expand to: never more than needed to show "+ Neu" and all targets,
 * and never more than TRAY_ROWS.max (1 means everything fits in one row, so no resize handle).
 */
export function maxTrayRows(targets: number, cols: number): number {
  const needed = Math.ceil((targets + 1) / Math.max(1, cols));
  return Math.max(TRAY_ROWS.min, Math.min(TRAY_ROWS.max, needed));
}

/**
 * Rows after dragging the tray's handle by `dy` (negative = up = more rows). It snaps to the
 * next row once the drag passes half a row; a fast flick moves exactly one step.
 */
export function snapTrayRows(
  start: number,
  dy: number,
  rowHeight: number,
  velocityY: number,
  fastVelocity: number,
  maxRows: number = TRAY_ROWS.max
): number {
  const top = Math.max(TRAY_ROWS.min, Math.min(TRAY_ROWS.max, maxRows));
  const clamp = (n: number) => Math.max(TRAY_ROWS.min, Math.min(top, n));
  if (Math.abs(velocityY) > fastVelocity) return clamp(start + (velocityY < 0 ? 1 : -1));
  return clamp(Math.round(start - dy / Math.max(1, rowHeight)));
}

/** Row count to display live while the user drags the tray to `height`. */
export function liveTrayRows(height: number, rowHeight: number, maxRows: number): number {
  'worklet';
  const top = Math.max(TRAY_ROWS.min, Math.min(TRAY_ROWS.max, maxRows));
  return Math.max(TRAY_ROWS.min, Math.min(top, Math.round(height / Math.max(1, rowHeight))));
}

/**
 * Up to `max` sticker URIs for the dragged stack: the grabbed sticker first (on top), followed by
 * the other moving stickers in pack order. Uses still frames when available for 120fps dragging.
 */
export function liftedStackUris(
  stickers: readonly { fileName: string; fileUri: string; stillUri?: string; createdAt: number }[],
  files: readonly string[],
  grabbed: string,
  max = 3
): string[] {
  const ordered = [grabbed, ...files.filter((f) => f !== grabbed)];
  const uris: string[] = [];
  for (const name of ordered) {
    if (uris.length >= max) break;
    const st = stickers.find((s) => s.fileName === name);
    if (st) uris.push(`${st.stillUri ?? st.fileUri}?v=${st.createdAt}`);
  }
  return uris;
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
  'worklet';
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

