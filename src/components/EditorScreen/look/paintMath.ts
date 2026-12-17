/** Pen strokes from screen touches, normalized to the picture. */
import type { PaintStroke } from '../../../types';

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
