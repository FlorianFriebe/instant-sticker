/** Shared four-corner rounding calculations for the controls, style and live canvas. */
import type { CornerRadii } from '../../../types';

export const ALL_CORNERS = 15;
export const uniformRadii = (ratio: number): CornerRadii => [ratio, ratio, ratio, ratio];
export const mixedRadii = (radii: CornerRadii): boolean => radii.some((r) => r !== radii[0]);

export function resolveRadii(ratio: number, radii?: CornerRadii): CornerRadii {
  return radii ?? uniformRadii(ratio);
}

export function updateRadii(radii: CornerRadii, mask: number, ratio: number): CornerRadii {
  const at = (i: number) => mask & (1 << i) ? ratio : radii[i]!;
  return [at(0), at(1), at(2), at(3)];
}

export function selectedRadius(radii: CornerRadii, mask: number): number {
  const selected = radii.filter((_, i) => mask & (1 << i));
  return selected.reduce((sum, r) => sum + r, 0) / Math.max(1, selected.length);
}

export function selectedMixed(radii: CornerRadii, mask: number): boolean {
  const selected = radii.filter((_, i) => mask & (1 << i));
  return selected.some((r) => r !== selected[0]);
}

export function scaleRadii(radii: CornerRadii, scale: number): CornerRadii {
  return [radii[0] * scale, radii[1] * scale, radii[2] * scale, radii[3] * scale];
}

export function roundedStyle(radii: CornerRadii) {
  return { borderTopLeftRadius: radii[0], borderTopRightRadius: radii[1], borderBottomRightRadius: radii[2], borderBottomLeftRadius: radii[3] };
}

export function parseRadii(value: unknown): CornerRadii | undefined {
  if (!Array.isArray(value) || value.length !== 4 || !value.every((n) => typeof n === 'number' && Number.isFinite(n))) return undefined;
  const clamp = (n: number) => Math.min(0.5, Math.max(0, n));
  return [clamp(value[0]), clamp(value[1]), clamp(value[2]), clamp(value[3])];
}
