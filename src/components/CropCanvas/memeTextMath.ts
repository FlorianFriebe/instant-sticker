/** Pure math of meme text boxes (size limits, drag, pinch, rotate), matching MemeTextStyle.kt. */
import type { MemeTextBox, MemeTextItem, MemeTextLayout } from '../../types';

/** Same limits as MemeTextBox.MIN_SIZE / MAX_SIZE in MemeTextStyle.kt. */
export const TEXT_BOX_MIN = 0.06;
export const TEXT_BOX_MAX = 3;
/** Line height relative to the text size, as MemeTextBox.LINE_HEIGHT in Kotlin. */
export const TEXT_LINE_HEIGHT = 1.12;

/** Which part of a text box is dragged. */
export type TextBoxHandle = 'left' | 'right' | 'top' | 'bottom' | 'corner';

const clamp = (v: number, lo: number, hi: number) => {
  "worklet";
  return Math.min(hi, Math.max(lo, v));
};
const RAD = Math.PI / 180;

/** Moves a box by a drag of (dx, dy) dp on a crop of cropW × cropH dp. */
export function moveTextBox(
  start: MemeTextBox,
  dx: number,
  dy: number,
  cropW: number,
  cropH: number
): MemeTextBox {
  "worklet";
  return {
    ...start,
    x: clamp(start.x + dx / Math.max(1, cropW), 0, 1),
    y: clamp(start.y + dy / Math.max(1, cropH), 0, 1),
  };
}

/**
 * New extent of one side when its edge is dragged by `delta` (fraction of the
 * image). `sign` is +1 for the right/bottom edge and -1 for the left/top edge;
 * the opposite edge stays where it is.
 */
function dragEdge(center: number, size: number, delta: number, sign: 1 | -1) {
  "worklet";
  const anchor = center - (sign * size) / 2;
  const nextSize = clamp(size + sign * delta, TEXT_BOX_MIN, TEXT_BOX_MAX);
  return { center: anchor + (sign * nextSize) / 2, size: nextSize };
}

/**
 * Resizes a box by dragging one of its handles: the side handles change only
 * the width or the height, the corner handle (bottom right) changes both.
 */
export function resizeTextBox(
  start: MemeTextBox,
  handle: TextBoxHandle,
  dx: number,
  dy: number,
  cropW: number,
  cropH: number
): MemeTextBox {
  "worklet";
  const fx = dx / Math.max(1, cropW);
  const fy = dy / Math.max(1, cropH);
  let { x, y, w, h } = start;
  if (handle === 'left' || handle === 'right' || handle === 'corner') {
    const edge = dragEdge(x, w, fx, handle === 'left' ? -1 : 1);
    x = edge.center;
    w = edge.size;
  }
  if (handle === 'top' || handle === 'bottom' || handle === 'corner') {
    const edge = dragEdge(y, h, fy, handle === 'top' ? -1 : 1);
    y = edge.center;
    h = edge.size;
  }
  return { ...start, x, y, w, h };
}

/**
 * Two-finger gesture: scales the box evenly by `factor` (pinch) and moves it
 * by (dx, dy) dp. Keeps the box's own width/height ratio, so a distorted text
 * stays distorted the same way.
 */
export function pinchTextBox(
  start: MemeTextBox,
  factor: number,
  dx: number,
  dy: number,
  cropW: number,
  cropH: number
): MemeTextBox {
  "worklet";
  const lo = Math.max(TEXT_BOX_MIN / start.w, TEXT_BOX_MIN / start.h);
  const hi = Math.min(TEXT_BOX_MAX / start.w, TEXT_BOX_MAX / start.h);
  const f = clamp(factor, lo, Math.max(lo, hi));
  const moved = moveTextBox(start, dx, dy, cropW, cropH);
  return { ...moved, w: start.w * f, h: start.h * f, r: start.r };
}

/** Size the text is wrapped and sized in before it is stretched to its box. */
export function textLayoutSize(item: Pick<MemeTextItem, 'box' | 'stretch'>): { w: number; h: number } {
  const s = item.stretch;
  if (!s) return { w: item.box.w, h: item.box.h };
  return { w: clamp(s.w, TEXT_BOX_MIN, TEXT_BOX_MAX), h: clamp(s.h, TEXT_BOX_MIN, TEXT_BOX_MAX) };
}

/** Horizontal and vertical stretch of a text (1, 1 = undistorted). */
export function textStretchScale(item: Pick<MemeTextItem, 'box' | 'stretch'>): { sx: number; sy: number } {
  const l = textLayoutSize(item);
  return { sx: item.box.w / l.w, sy: item.box.h / l.h };
}

/**
 * True when the handles pulled the text out of its natural shape (more than 2 %).
 * Growing or shrinking evenly (pinch) is no distortion.
 */
export function isDistorted(item: Pick<MemeTextItem, 'box' | 'stretch'>): boolean {
  const { sx, sy } = textStretchScale(item);
  return Math.abs(sx / sy - 1) > 0.02;
}

/** Chain closed (the default): the text only grows or shrinks evenly and is never squashed. */
/** True for a layer that shows something: text with visible characters, or a picture. */
export function hasContent(item: Pick<MemeTextItem, 'text' | 'image' | 'line'>): boolean {
  return item.image !== undefined || item.line !== undefined || item.text.trim().length > 0;
}

export function isRatioLocked(item: Pick<MemeTextItem, 'locked'>): boolean {
  return item.locked !== false;
}

/** Grows or shrinks a box evenly by `factor` around its centre, within the size limits. */
export function scaleBoxEvenly(start: MemeTextBox, factor: number): MemeTextBox {
  "worklet";
  const lo = Math.max(TEXT_BOX_MIN / start.w, TEXT_BOX_MIN / start.h);
  const hi = Math.min(TEXT_BOX_MAX / start.w, TEXT_BOX_MAX / start.h);
  const f = clamp(factor, lo, Math.max(lo, hi));
  return { ...start, w: start.w * f, h: start.h * f };
}

/**
 * Corner handle with the chain closed: the box grows evenly by how far the
 * finger moves along its diagonal; its top-left corner stays put on screen,
 * also when the box is turned.
 */
export function scaleTextBoxByCorner(
  start: MemeTextBox,
  dx: number,
  dy: number,
  cropW: number,
  cropH: number
): MemeTextBox {
  "worklet";
  const a = (start.r ?? 0) * RAD;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const lx = dx * cos + dy * sin;
  const ly = -dx * sin + dy * cos;
  const W = start.w * Math.max(1, cropW);
  const H = start.h * Math.max(1, cropH);
  const scaled = scaleBoxEvenly(start, 1 + (lx * W + ly * H) / Math.max(1, W * W + H * H));
  // Centre moves by half the growth along the box's own axes.
  const gx = ((scaled.w - start.w) * Math.max(1, cropW)) / 2;
  const gy = ((scaled.h - start.h) * Math.max(1, cropH)) / 2;
  return {
    ...scaled,
    x: start.x + (gx * cos - gy * sin) / Math.max(1, cropW),
    y: start.y + (gx * sin + gy * cos) / Math.max(1, cropH),
  };
}

/** Toggle the ratio constraint while preserving the current box and layout. */
export function toggleRatioLock<T extends Pick<MemeTextItem, 'locked'>>(item: T): T {
  return { ...item, locked: !isRatioLocked(item) };
}

/** Long side of the exported sticker in px. */
export const STICKER_PX = 512;

/** Size of a box in px on the 512 px sticker (the crop is fitted into it). */
export function boxSizePx(box: Pick<MemeTextBox, 'w' | 'h'>, aspect: number): { w: number; h: number } {
  const a = Math.max(0.01, aspect);
  const cropW = a >= 1 ? STICKER_PX : STICKER_PX * a;
  const cropH = a >= 1 ? STICKER_PX / a : STICKER_PX;
  return { w: Math.round(box.w * cropW), h: Math.round(box.h * cropH) };
}

/**
 * "Breite"/"Höhe" stepper: changes one side by `deltaPx` (px on the sticker).
 * With the chain closed the other side follows, so the text keeps its shape.
 */
export function stepBoxSize(
  start: MemeTextBox,
  side: 'w' | 'h',
  deltaPx: number,
  aspect: number,
  locked: boolean
): MemeTextBox {
  const px = boxSizePx(start, aspect);
  const cur = side === 'w' ? px.w : px.h;
  const factor = Math.max(1, cur + deltaPx) / Math.max(1, cur);
  if (locked) return scaleBoxEvenly(start, factor);
  const next = clamp(start[side] * factor, TEXT_BOX_MIN, TEXT_BOX_MAX);
  return { ...start, [side]: next };
}

/**
 * Like resizeTextBox, for a box turned by `box.r` degrees: the drag is turned
 * into the box's own axes and the opposite edge stays put on screen.
 */
export function resizeRotatedTextBox(
  start: MemeTextBox,
  handle: TextBoxHandle,
  dx: number,
  dy: number,
  cropW: number,
  cropH: number
): MemeTextBox {
  "worklet";
  const a = (start.r ?? 0) * RAD;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const local = resizeTextBox(start, handle, dx * cos + dy * sin, -dx * sin + dy * cos, cropW, cropH);
  const cx = (local.x - start.x) * cropW;
  const cy = (local.y - start.y) * cropH;
  return {
    ...local,
    x: start.x + (cx * cos - cy * sin) / Math.max(1, cropW),
    y: start.y + (cx * sin + cy * cos) / Math.max(1, cropH),
  };
}

/** Angles a turned text snaps to, and how close (degrees) it has to come. */
const SNAP_EVERY_DEG = 45;
const SNAP_ANGLE_DEG = 7;

/** Angle in (-180, 180]; snapped to 0°, ±45°, ±90° … when close. */
export function snapAngle(deg: number): { angle: number; snapped: boolean } {
  "worklet";
  let a = ((deg % 360) + 360) % 360;
  if (a > 180) a -= 360;
  const nearest = Math.round(a / SNAP_EVERY_DEG) * SNAP_EVERY_DEG;
  if (Math.abs(a - nearest) <= SNAP_ANGLE_DEG) return { angle: nearest === -180 ? 180 : nearest, snapped: true };
  return { angle: a, snapped: false };
}

/** Where the n-th new text appears: top, bottom, middle, then in between. */
const NEW_TEXT_Y = [0.15, 0.85, 0.5, 0.32, 0.68];

export function newTextBox(index: number): MemeTextBox {
  return { x: 0.5, y: NEW_TEXT_Y[index % NEW_TEXT_Y.length]!, w: 0.86, h: 0.2 };
}

/**
 * Rough layout used until (or when) the native layout is not available:
 * manual lines only, average glyph width 0.6 × the text size.
 * `aspect` is the width/height of the cropped image.
 */
export function estimateTextLayout(
  text: string,
  caps: boolean,
  box: MemeTextBox,
  aspect: number
): MemeTextLayout {
  const shown = caps ? text.trim().toUpperCase() : text.trim();
  const lines = shown.length > 0 ? shown.split('\n') : [''];
  const longest = Math.max(1, ...lines.map((l) => l.length));
  const byWidth = box.w / (longest * 0.6);
  const byHeight = box.h / Math.max(0.05, aspect) / (lines.length * TEXT_LINE_HEIGHT);
  return { fontRatio: Math.max(0.01, Math.min(byWidth, byHeight)), lines };
}

/** Handle zones extend outside a selected layer, with an adaptive free centre for movement. */
export function layerHandleHit(x: number, y: number, w: number, h: number, locked: boolean, chain: boolean, corner: number, target: number): TextBoxHandle | 'body' | 'chain' | null {
  'worklet';
  const reach = target / 2;
  const centerX = Math.min(reach, w / 4);
  const centerY = Math.min(reach, h / 4);
  if (x > centerX && x < w - centerX && y > centerY && y < h - centerY) return 'body';
  if (!locked) {
    if (x <= centerX && x >= -reach && Math.abs(y - h / 2) <= Math.min(reach, h / 4)) return 'left';
    if (x >= w - centerX && x <= w + reach && Math.abs(y - h / 2) <= Math.min(reach, h / 4)) return 'right';
    if (y <= centerY && y >= -reach && Math.abs(x - w / 2) <= Math.min(reach, w / 4)) return 'top';
    if (y >= h - centerY && y <= h + reach && Math.abs(x - w / 2) <= Math.min(reach, w / 4)) return 'bottom';
  }
  if (chain && Math.hypot(x, y) <= corner) return 'chain';
  if (Math.hypot(x - w, y - h) <= corner) return 'corner';
  return null;
}
