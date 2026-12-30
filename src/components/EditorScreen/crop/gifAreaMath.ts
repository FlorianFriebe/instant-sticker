/** Areas of a screen recording that may be the GIF (#462): which one the crop stands on, which comes next. No React. */
import type { NormalizedCrop, SmartCropResult } from '../../../types';

/** Rounding between native and JS; a crop moved by hand is further away. */
const SAME = 0.004;

/** Every area found, the chosen one first; empty when there is nothing to choose. */
export function areasOf(found: SmartCropResult): NormalizedCrop[] {
  const areas: NormalizedCrop[] = [];
  for (const { x, y, width, height } of [found, ...(found.others ?? [])]) {
    const area = { x, y, width, height };
    // Two hits can end on the same edges; one of them is enough.
    if (areaIndex(areas, area) === null) areas.push(area);
  }
  return areas.length > 1 ? areas : [];
}

const sameArea = (a: NormalizedCrop, b: NormalizedCrop) =>
  Math.abs(a.x - b.x) < SAME && Math.abs(a.y - b.y) < SAME && Math.abs(a.width - b.width) < SAME && Math.abs(a.height - b.height) < SAME;

/** Index of the area the crop stands on, or null. */
export function areaIndex(areas: NormalizedCrop[], crop: NormalizedCrop): number | null {
  const index = areas.findIndex((area) => sameArea(area, crop));
  return index < 0 ? null : index;
}

/** The smallest area under a tap (x/y from 0 to 1), or null. */
export function areaAt(areas: NormalizedCrop[], x: number, y: number): NormalizedCrop | null {
  const hit = areas.filter((a) => x >= a.x && x <= a.x + a.width && y >= a.y && y <= a.y + a.height);
  return hit.sort((a, b) => a.width * a.height - b.width * b.height)[0] ?? null;
}
