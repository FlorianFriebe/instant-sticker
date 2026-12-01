/** Pure helpers for `Slider`, kept free of React so they can be unit tested. */

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Map a touch x position on the track to a value, snapped to `step`. */
export function valueFromPosition(
  x: number,
  trackWidth: number,
  min: number,
  max: number,
  step: number,
): number {
  if (trackWidth <= 0) return min;
  const raw = min + (clamp(x, 0, trackWidth) / trackWidth) * (max - min);
  const snapped = step > 0 ? Math.round((raw - min) / step) * step + min : raw;
  return Number(clamp(snapped, min, max).toFixed(4));
}

/** Fraction 0..1 of the track that `value` fills. */
export function fractionFromValue(value: number, min: number, max: number): number {
  if (max <= min) return 0;
  return (clamp(value, min, max) - min) / (max - min);
}
