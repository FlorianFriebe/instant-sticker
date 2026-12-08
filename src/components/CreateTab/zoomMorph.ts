/** Math of the gallery pinch zoom: keeps the photo under the fingers in place when the columns change. */
import { Space } from '../../theme';
import { TILE_GAP, tileSizeFor } from './galleryLayout';

/**
 * Geometry of the gallery zoom, like the system galleries: every photo glides from its place in
 * one grid to its place in the next while the fingers pinch. All functions are worklets without
 * React, in the coordinates of the grid view (x from its left edge, y from its top edge).
 */

/** Place of one tile on screen. */
export interface TileRect {
  x: number;
  y: number;
  size: number;
}

/** What the zoom needs to know about the list. */
export interface GridFrame {
  /** Height of the list header above the first row. */
  gridTop: number;
  /** Visible height of the list. */
  height: number;
  /** Loaded items. */
  count: number;
  /** Height of the list footer below the last row. */
  tail: number;
  /** Width of the grid view (the window: it changes when a tablet turns). */
  width: number;
  /** Fewest and most columns of this grid. */
  min: number;
  max: number;
}

/** The photo under the fingers when the pinch started, and where on it they were. */
export interface ZoomAnchor {
  index: number;
  /** 0 = top edge of its row, 1 = top edge of the next row. */
  v: number;
  /** Finger height in the grid view. */
  fy: number;
}

/** Which two grids a pinch is between. */
export interface ZoomState {
  /** Grid the pinch starts from (p = 0). */
  a: number;
  /** Grid it is heading for (p = 1); equal to `a` when there is none in that direction. */
  b: number;
  /** Pinch (log scale) at which grid `a` is exact. */
  base: number;
  /** 0 = grid `a`, 1 = grid `b`. */
  p: number;
}

/** Row height of a grid with `cols` columns (tile plus gap). */
export function pitchFor(cols: number, width: number): number {
  'worklet';
  return tileSizeFor(cols, width) + TILE_GAP;
}

/** Where tile `index` sits in a `cols`-column grid scrolled to `scroll`. */
export function cellRect(index: number, cols: number, scroll: number, gridTop: number, width: number): TileRect {
  'worklet';
  const pitch = pitchFor(cols, width);
  const row = Math.floor(index / cols);
  const col = index % cols;
  return { x: Space.lg + col * pitch, y: gridTop + row * pitch - scroll, size: tileSizeFor(cols, width) };
}

/** Furthest the list can scroll with `cols` columns. */
export function maxScrollFor(cols: number, f: GridFrame): number {
  'worklet';
  const rows = Math.ceil(f.count / cols);
  return Math.max(0, f.gridTop + rows * pitchFor(cols, f.width) + f.tail - f.height);
}

/** The photo under the fingers, or null when they are on the header. */
export function anchorAt(fx: number, fy: number, cols: number, scroll: number, f: GridFrame): ZoomAnchor | null {
  'worklet';
  const pitch = pitchFor(cols, f.width);
  const contentY = fy + scroll - f.gridTop;
  if (contentY < 0 || f.count <= 0) return null;
  const col = Math.min(cols - 1, Math.max(0, Math.floor((fx - Space.lg) / pitch)));
  const index = Math.min(f.count - 1, Math.floor(contentY / pitch) * cols + col);
  const v = Math.min(1, Math.max(0, (contentY - Math.floor(index / cols) * pitch) / pitch));
  return { index, v, fy };
}

/**
 * Scroll offset of a `cols`-column grid that keeps the anchor photo at the fingers' height.
 * Without an anchor (fingers on the header) the list keeps `start`, its offset before the pinch.
 */
export function scrollFor(anchor: ZoomAnchor | null, cols: number, start: number, f: GridFrame): number {
  'worklet';
  const wanted =
    anchor === null ? start : f.gridTop + (Math.floor(anchor.index / cols) + anchor.v) * pitchFor(cols, f.width) - anchor.fy;
  return Math.round(Math.min(maxScrollFor(cols, f), Math.max(0, wanted)));
}

/** First and last index with a tile on screen (last < first when none). */
export function visibleRange(cols: number, scroll: number, f: GridFrame): { first: number; last: number } {
  'worklet';
  const pitch = pitchFor(cols, f.width);
  const firstRow = Math.max(0, Math.floor((scroll - f.gridTop) / pitch));
  const lastRow = Math.floor((scroll + f.height - f.gridTop) / pitch);
  return { first: Math.min(f.count, firstRow * cols), last: Math.min(f.count - 1, (lastRow + 1) * cols - 1) };
}

/** The tile between its place in two grids: 0 = `from`, 1 = `to`. */
export function mixRect(from: TileRect, to: TileRect, p: number): TileRect {
  'worklet';
  return {
    x: from.x + (to.x - from.x) * p,
    y: from.y + (to.y - from.y) * p,
    size: from.size + (to.size - from.size) * p,
  };
}

/** Width and column range of the grid being zoomed. */
export type ZoomRange = Pick<GridFrame, 'width' | 'min' | 'max'>;

function hasGrid(cols: number, g: ZoomRange): boolean {
  'worklet';
  return cols >= g.min && cols <= g.max;
}

/**
 * Follows the pinch (`pinch` = log of the finger scale since the start). Spreading the fingers
 * heads for fewer columns, pinching in for more; past the next grid the pinch carries on to the
 * one after, so a long pinch goes through several grids.
 */
export function zoomStep(state: ZoomState, pinch: number, g: ZoomRange): ZoomState {
  'worklet';
  let { a, base } = state;
  for (;;) {
    const d = pinch - base;
    const b = d > 0 ? a - 1 : d < 0 ? a + 1 : state.a === a ? state.b : a;
    if (!hasGrid(b, g) || b === a) return { a, b: a, base, p: 0 };
    const span = Math.log(tileSizeFor(b, g.width) / tileSizeFor(a, g.width));
    const p = d / span;
    if (p < 1 || !hasGrid(b + (b - a), g)) return { a, b, base, p: Math.min(1, Math.max(0, p)) };
    base += span;
    a = b;
  }
}

/** Pinch scale with the dead zone taken out, as a log scale. */
export function pinchLog(scale: number, deadZone: number): number {
  'worklet';
  const log = Math.log(Math.max(scale, 1e-3));
  return Math.sign(log) * Math.max(0, Math.abs(log) - deadZone);
}
