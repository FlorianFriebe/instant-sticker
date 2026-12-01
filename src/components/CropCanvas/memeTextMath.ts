import type { MemeTextBox } from '../../types';

/** Same limits as MemeTextBox.MIN_SCALE / MAX_SCALE in MemeTextStyle.kt. */
export const TEXT_SCALE_MIN = 0.4;
export const TEXT_SCALE_MAX = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Preview font size (dp) matching the native renderer: the crop is fitted into
 * 512×512, sized like StickerGeometry.memeTextBaseSize and scaled back to the canvas.
 */
export function previewFontSize(cropW: number, cropH: number, scale: number): number {
  const maxSide = Math.max(1, cropW, cropH);
  const minSide512 = (512 * Math.min(cropW, cropH)) / maxSide;
  const base512 = clamp(minSide512 * 0.145, 22, 84);
  const size512 = clamp(base512 * clamp(scale, TEXT_SCALE_MIN, TEXT_SCALE_MAX), 12, 220);
  return (size512 * maxSide) / 512;
}

/** Moves a box by a drag of (dx, dy) dp on a crop of cropW × cropH dp. */
export function moveTextBox(
  start: MemeTextBox,
  dx: number,
  dy: number,
  cropW: number,
  cropH: number
): MemeTextBox {
  return {
    ...start,
    x: clamp(start.x + dx / Math.max(1, cropW), 0, 1),
    y: clamp(start.y + dy / Math.max(1, cropH), 0, 1),
  };
}

/**
 * Scales a box by dragging its corner handle: pulling the corner outward by the
 * box's own width doubles the size.
 */
export function scaleTextBox(
  start: MemeTextBox,
  dx: number,
  dy: number,
  startWidth: number
): MemeTextBox {
  const factor = 1 + (dx + dy) / (2 * Math.max(1, startWidth));
  return { ...start, scale: clamp(start.scale * factor, TEXT_SCALE_MIN, TEXT_SCALE_MAX) };
}
