/** Pen strokes follow the photo when it is turned or mirrored. */
import type { PaintStroke } from '../../../types';

/** Points of a stroke after turning the photo clockwise: (x, y) → (1 − y, x). */
export function turnStrokeClockwise(s: PaintStroke): PaintStroke {
  const points = s.points.map((_, i) => (i % 2 === 0 ? 1 - s.points[i + 1]! : s.points[i - 1]!));
  return { ...s, points };
}

/** Points of a stroke after mirroring the photo: (x, y) → (1 − x, y). */
export function mirrorStroke(s: PaintStroke): PaintStroke {
  return { ...s, points: s.points.map((v, i) => (i % 2 === 0 ? 1 - v : v)) };
}

/**
 * Stroke from screen points inside an image box: points normalized to the box,
 * width (screen dp) to the box's long side.
 */
export function strokeFromScreen(
  screen: number[],
  box: { left: number; top: number; width: number; height: number },
  widthDp: number,
  color: string
): PaintStroke {
  const w = Math.max(1, box.width);
  const h = Math.max(1, box.height);
  const points = screen.map((v, i) => (i % 2 === 0 ? (v - box.left) / w : (v - box.top) / h));
  return { color, width: widthDp / Math.max(w, h), points };
}
