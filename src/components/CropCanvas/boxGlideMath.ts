/**
 * The picture glides instead of jumping when the canvas gets taller or shorter (tool sheet
 * folded or opened): from the old picture box to the new one as a transform (pure, tested).
 */
import type { Box } from './cropMath';

export interface BoxGlide {
  /** Uniform scale, applied around the centre of the canvas. */
  scale: number;
  dx: number;
  dy: number;
}

/** Below this change (dp) a new box is not worth a glide. */
const MIN_CHANGE = 4;

/**
 * Transform that draws the `next` box where the `prev` box was, inside a canvas of
 * `canvasW` × `canvasH` (the new size; transforms act around its centre). Null when there is
 * nothing to glide: first layout, a width change (turning the device, split screen) or a tiny move.
 */
export function boxGlideFrom(
  prev: Box | null,
  next: Box,
  prevCanvasW: number,
  canvasW: number,
  canvasH: number
): BoxGlide | null {
  if (!prev || prev.width <= 0 || prev.height <= 0 || next.width <= 0 || next.height <= 0) return null;
  if (Math.abs(prevCanvasW - canvasW) > 1) return null;
  const moved =
    Math.abs(prev.left - next.left) + Math.abs(prev.top - next.top) + Math.abs(prev.width - next.width);
  if (moved < MIN_CHANGE) return null;
  const scale = prev.width / next.width;
  const cx = canvasW / 2;
  const cy = canvasH / 2;
  const nextCx = next.left + next.width / 2;
  const nextCy = next.top + next.height / 2;
  const prevCx = prev.left + prev.width / 2;
  const prevCy = prev.top + prev.height / 2;
  // prevCentre = c + scale · (nextCentre − c) + d
  return {
    scale,
    dx: prevCx - cx - scale * (nextCx - cx),
    dy: prevCy - cy - scale * (nextCy - cy),
  };
}
