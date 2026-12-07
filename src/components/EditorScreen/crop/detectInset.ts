/** Pulls a detected frame (auto crop, tap-to-frame) a few pixels inward, so no light edge of the source shows. */
import type { NormalizedCrop } from '../../../types';

/** Inset per side: this share of the frame's shorter side, at least MIN_PX and at most MAX_PX source pixels. */
const SHARE = 0.012;
const MIN_PX = 3;
const MAX_PX = 12;

/**
 * The same pixel amount comes off every side, so a square stays a square.
 * The full picture (nothing detected) and frames too small to shrink stay as they are.
 */
export function insetDetectedCrop(crop: NormalizedCrop, srcW: number, srcH: number): NormalizedCrop {
  if (srcW <= 0 || srcH <= 0) return crop;
  const full = crop.x <= 0 && crop.y <= 0 && crop.width >= 1 && crop.height >= 1;
  if (full) return crop;
  const wPx = crop.width * srcW;
  const hPx = crop.height * srcH;
  const px = Math.min(MAX_PX, Math.max(MIN_PX, Math.round(Math.min(wPx, hPx) * SHARE)));
  if (wPx <= px * 8 || hPx <= px * 8) return crop;
  const dx = px / srcW;
  const dy = px / srcH;
  return { x: crop.x + dx, y: crop.y + dy, width: crop.width - 2 * dx, height: crop.height - 2 * dy };
}
