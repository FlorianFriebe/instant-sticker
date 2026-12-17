/**
 * Drawn lines as normal layers (#307, #310): a pen stroke becomes a layer whose box is the
 * line's hull on the crop; its points are kept relative to that box, so moving, scaling,
 * turning and mirroring the box moves the line. No React, so it is testable.
 */
import type { MemeTextBox, MemeTextItem, MemeTextStyle, NormalizedCrop, PaintStroke } from '../../../types';
import { shapePoints } from '../look/penShapeMath';
import { eraseArea, strokesHitBy, type EraserMode } from '../look/eraseMath';

/** Smallest box side (fraction of the crop), the same as `MemeTextBox.MIN_SIZE` in Kotlin. */
export const LINE_MIN_BOX = 0.06;

export type LineLayer = MemeTextItem & { line: NonNullable<MemeTextItem['line']> };

export const isLine = (item: MemeTextItem): item is LineLayer => item.line !== undefined;

/** Size of the source picture in px. */
interface Size {
  width: number;
  height: number;
}

const cropPx = (crop: NormalizedCrop, src: Size) => {
  const w = Math.max(1e-6, crop.width * src.width);
  const h = Math.max(1e-6, crop.height * src.height);
  return { w, h, long: Math.max(w, h) };
};

/** How much the box was scaled since the line was drawn (for its width). */
export function lineScale(item: Pick<MemeTextItem, 'box' | 'stretch'>): number {
  const s = item.stretch ?? { w: item.box.w, h: item.box.h };
  return Math.sqrt(Math.max(1e-6, (item.box.w / Math.max(1e-6, s.w)) * (item.box.h / Math.max(1e-6, s.h))));
}

/**
 * A stroke from the pen (points normalized to the picture, width to its long side) as a
 * layer on the crop. Lines start cut off at the picture's edge, as they always were.
 */
export function strokeToLayer(stroke: PaintStroke, crop: NormalizedCrop, src: Size, id: string, style: MemeTextStyle): LineLayer {
  const c = cropPx(crop, src);
  const width = (stroke.width * Math.max(src.width, src.height)) / c.long;
  const us: number[] = [];
  const vs: number[] = [];
  for (let i = 0; i + 1 < stroke.points.length; i += 2) {
    us.push((stroke.points[i]! - crop.x) / Math.max(1e-6, crop.width));
    vs.push((stroke.points[i + 1]! - crop.y) / Math.max(1e-6, crop.height));
  }
  if (us.length === 0) {
    us.push(0.5);
    vs.push(0.5);
  }
  // Half the line width on every side, so the round ends stay inside the box.
  const padX = stroke.shape ? 0 : (width * c.long) / 2 / c.w;
  const padY = stroke.shape ? 0 : (width * c.long) / 2 / c.h;
  let left = Math.min(...us) - padX;
  let right = Math.max(...us) + padX;
  let top = Math.min(...vs) - padY;
  let bottom = Math.max(...vs) + padY;
  if (right - left < LINE_MIN_BOX) {
    const mid = (left + right) / 2;
    left = mid - LINE_MIN_BOX / 2;
    right = mid + LINE_MIN_BOX / 2;
  }
  if (bottom - top < LINE_MIN_BOX) {
    const mid = (top + bottom) / 2;
    top = mid - LINE_MIN_BOX / 2;
    bottom = mid + LINE_MIN_BOX / 2;
  }
  if (stroke.shape === 'circle') {
    const side = Math.max((right - left) * c.w, (bottom - top) * c.h);
    const cx = (left + right) / 2;
    const cy = (top + bottom) / 2;
    left = cx - side / c.w / 2;
    right = cx + side / c.w / 2;
    top = cy - side / c.h / 2;
    bottom = cy + side / c.h / 2;
  }
  const w = right - left;
  const h = bottom - top;
  const points: number[] = [];
  us.forEach((u, i) => points.push((u - left) / w, (vs[i]! - top) / h));
  const box: MemeTextBox = { x: left + w / 2, y: top + h / 2, w, h };
  return {
    id,
    text: '',
    style,
    box,
    stretch: { w, h },
    clip: true,
    line: { color: stroke.color, width, points: stroke.shape ? [] : points, ...(stroke.shape && { shape: stroke.shape }), ...(stroke.smooth && { smooth: true }), ...(stroke.opacity !== undefined && stroke.opacity < 1 ? { opacity: stroke.opacity } : {}) },
  };
}

/** Points of a line layer in px inside its (unturned) box of `boxW` × `boxH`, mirrored if set. */
export function linePointsInBox(item: LineLayer, boxW: number, boxH: number): number[] {
  const points = item.line.shape ? shapePoints(item.line.shape, 0, 0, 1, 1) : item.line.points;
  return points.map((v, i) =>
    i % 2 === 0 ? (item.flipX ? 1 - v : v) * boxW : (item.flipY ? 1 - v : v) * boxH
  );
}

/** Line width in px on a crop of `cropW` × `cropH` px. */
export function lineWidthPx(item: LineLayer, cropW: number, cropH: number): number {
  return item.line.width * Math.max(cropW, cropH) * (item.line.shape ? 1 : lineScale(item));
}

/**
 * The layer back as a stroke on the picture, with its place, size, turn and mirror applied
 * (for the eraser, which works on the picture).
 */
export function layerToStroke(item: LineLayer, crop: NormalizedCrop, src: Size): PaintStroke {
  const c = cropPx(crop, src);
  const bw = item.box.w * c.w;
  const bh = item.box.h * c.h;
  const local = linePointsInBox(item, bw, bh);
  const rad = ((item.box.r ?? 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const cx = item.box.x * c.w;
  const cy = item.box.y * c.h;
  const points: number[] = [];
  for (let i = 0; i + 1 < local.length; i += 2) {
    const px = local[i]! - bw / 2;
    const py = local[i + 1]! - bh / 2;
    const X = cx + px * cos - py * sin;
    const Y = cy + px * sin + py * cos;
    points.push(crop.x + (X / c.w) * crop.width, crop.y + (Y / c.h) * crop.height);
  }
  const width = (item.line.width * (item.line.shape ? 1 : lineScale(item)) * c.long) / Math.max(src.width, src.height);
  return { color: item.line.color, width, points, ...(item.line.smooth && { smooth: true }), ...(item.line.opacity !== undefined ? { opacity: item.line.opacity } : {}) };
}

/**
 * Spots along a line (px in its box) where a finger can grab it while it is not selected
 * (#309): one every `step` px, so the empty parts of its box stay free for other touches.
 */
export function lineGrabSpots(item: LineLayer, boxW: number, boxH: number, step: number, max = 160): { x: number; y: number }[] {
  const p = linePointsInBox(item, boxW, boxH);
  const out: { x: number; y: number }[] = [];
  if (p.length < 2) return out;
  out.push({ x: p[0]!, y: p[1]! });
  let carry = 0;
  for (let i = 2; i + 1 < p.length; i += 2) {
    const ax = p[i - 2]!;
    const ay = p[i - 1]!;
    const dx = p[i]! - ax;
    const dy = p[i + 1]! - ay;
    const len = Math.hypot(dx, dy);
    let t = step - carry;
    while (t <= len) {
      out.push({ x: ax + (dx * t) / len, y: ay + (dy * t) / len });
      t += step;
    }
    carry = len - (t - step);
  }
  out.push({ x: p[p.length - 2]!, y: p[p.length - 1]! });
  if (out.length <= max) return out;
  const every = out.length / max;
  return Array.from({ length: max }, (_, i) => out[Math.floor(i * every)]!);
}

/**
 * "Stift → Radierer" on line layers: each line is taken back onto the picture, erased there
 * (`eraseMath`), and what is left becomes layers again at the same place in the order.
 * Returns `list` itself when nothing was touched.
 */
export function eraseLineLayers(
  list: MemeTextItem[],
  eraser: PaintStroke,
  aspect: number,
  mode: EraserMode,
  crop: NormalizedCrop,
  src: Size,
  newId: () => string
): MemeTextItem[] {
  let changed = false;
  const out: MemeTextItem[] = [];
  for (const item of list) {
    if (!isLine(item) || item.hidden || item.pinned) {
      out.push(item);
      continue;
    }
    const stroke = layerToStroke(item, crop, src);
    if (mode === 'stroke') {
      if (strokesHitBy([stroke], eraser, aspect).length > 0) changed = true;
      else out.push(item);
      continue;
    }
    const pieces = eraseArea([stroke], eraser, aspect);
    if (pieces.length === 1 && pieces[0] === stroke) {
      out.push(item);
      continue;
    }
    changed = true;
    for (const piece of pieces) {
      out.push({
        ...strokeToLayer(piece, crop, src, newId(), item.style),
        clip: item.clip,
        ...(item.opacity !== undefined ? { opacity: item.opacity } : {}),
      });
    }
  }
  return changed ? out : list;
}

/**
 * Drafts from before #307 kept their lines in `style.strokes`: they become layers under the
 * texts, so the sticker looks as it did.
 */
export function withLegacyLines(
  texts: MemeTextItem[] | undefined,
  strokes: PaintStroke[] | undefined,
  crop: NormalizedCrop,
  src: Size,
  style: MemeTextStyle
): MemeTextItem[] | undefined {
  if (!strokes || strokes.length === 0) return texts;
  return [...strokes.map((s, i) => strokeToLayer(s, crop, src, `l${i}`, style)), ...(texts ?? [])];
}
