/** Centered source-pixel adjustments for free and fixed-aspect crop frames. */
import { MIN_CROP_FRAC, clamp } from '../../CropCanvas/cropMath';
import type { NormalizedCrop } from '../../../types';

const EPSILON = 1e-6;

export function cropPixelSteps(base: NormalizedCrop, sourceW: number, sourceH: number, locked: boolean) {
  const width = base.width * sourceW;
  const height = base.height * sourceH;
  const shorter = Math.min(width, height);
  if (shorter <= 0) return { x: 0, y: 0, min: 0, max: 0 };
  // For a fixed aspect, one step means one pixel per edge of the shorter side.
  const x = locked ? width / shorter : 1;
  const y = locked ? height / shorter : 1;
  const inward = Math.min(
    (width - sourceW * MIN_CROP_FRAC) / (2 * x),
    (height - sourceH * MIN_CROP_FRAC) / (2 * y),
  );
  const outward = Math.min(
    (base.x * sourceW) / x,
    ((1 - base.x - base.width) * sourceW) / x,
    (base.y * sourceH) / y,
    ((1 - base.y - base.height) * sourceH) / y,
  );
  return {
    x: x / sourceW,
    y: y / sourceH,
    min: -Math.max(0, Math.floor(inward + EPSILON)),
    max: Math.max(0, Math.floor(outward + EPSILON)),
  };
}

export function insetCropByPixels(base: NormalizedCrop, step: ReturnType<typeof cropPixelSteps>, pixels: number): NormalizedCrop {
  const amount = clamp(pixels, step.min, step.max);
  if (amount === 0) return base;
  const width = clamp(base.width + 2 * step.x * amount, Math.min(MIN_CROP_FRAC, base.width), 1);
  const height = clamp(base.height + 2 * step.y * amount, Math.min(MIN_CROP_FRAC, base.height), 1);
  return {
    x: clamp(base.x - step.x * amount, 0, 1 - width),
    y: clamp(base.y - step.y * amount, 0, 1 - height),
    width,
    height,
  };
}
