/**
 * Snapping of a moved text or sticker: its edges or middle catch on the middle and the edges
 * of the picture and on the other elements. Returns the help lines to show (fractions of the crop).
 */
import type { MemeTextBox } from '../../types';

/** Distance (dp) at which an edge or middle catches on a line. */
export const SNAP_DP = 8;

/** Help lines, as fractions of the crop: vertical lines at `x`, horizontal lines at `y`. */
export interface SnapLines {
  x: number[];
  y: number[];
}

interface Bounds {
  left: number;
  cx: number;
  right: number;
  top: number;
  cy: number;
  bottom: number;
}

/** Upright bounds (fractions of the crop) of a box turned by `r` degrees around its centre. */
export function boxBounds(box: MemeTextBox, cropW: number, cropH: number): Bounds {
  "worklet";
  const rad = ((box.r ?? 0) * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const wPx = box.w * cropW;
  const hPx = box.h * cropH;
  const halfW = (cos * wPx + sin * hPx) / 2 / Math.max(1, cropW);
  const halfH = (sin * wPx + cos * hPx) / 2 / Math.max(1, cropH);
  return {
    left: box.x - halfW,
    cx: box.x,
    right: box.x + halfW,
    top: box.y - halfH,
    cy: box.y,
    bottom: box.y + halfH,
  };
}

/** Best shift (fraction) that puts one of `anchors` on one of `targets`, within SNAP_DP. */
function nearest(anchors: number[], targets: number[], sizePx: number): { shift: number; line: number } | null {
  "worklet";
  let best: { shift: number; line: number } | null = null;
  for (const a of anchors) {
    for (const t of targets) {
      const dist = Math.abs(t - a) * sizePx;
      if (dist <= SNAP_DP && (!best || dist < Math.abs(best.shift) * sizePx)) best = { shift: t - a, line: t };
    }
  }
  return best;
}

/** Lines of `targets` that the snapped box now touches (shift already applied). */
function touching(anchors: number[], targets: number[], sizePx: number): number[] {
  "worklet";
  const hit = targets.filter((t) => anchors.some((a) => Math.abs(t - a) * sizePx < 0.5));
  return [...new Set(hit.map((t) => Math.round(t * 10000) / 10000))];
}

/**
 * Moves `box` so that its left/middle/right and top/middle/bottom catch on the middle and edges
 * of the picture or on those of `others`; each axis snaps on its own.
 */
export function snapMove(
  box: MemeTextBox,
  others: MemeTextBox[],
  cropW: number,
  cropH: number
): { box: MemeTextBox; lines: SnapLines } {
  "worklet";
  const me = boxBounds(box, cropW, cropH);
  const them = others.map((o) => boxBounds(o, cropW, cropH));
  const xs = [0, 0.5, 1, ...them.flatMap((b) => [b.left, b.cx, b.right])];
  const ys = [0, 0.5, 1, ...them.flatMap((b) => [b.top, b.cy, b.bottom])];
  const sx = nearest([me.left, me.cx, me.right], xs, cropW);
  const sy = nearest([me.top, me.cy, me.bottom], ys, cropH);
  const dx = sx?.shift ?? 0;
  const dy = sy?.shift ?? 0;
  const lines: SnapLines = {
    x: sx ? touching([me.left + dx, me.cx + dx, me.right + dx], xs, cropW) : [],
    y: sy ? touching([me.top + dy, me.cy + dy, me.bottom + dy], ys, cropH) : [],
  };
  return { box: { ...box, x: box.x + dx, y: box.y + dy }, lines };
}
