/** Aligns the dragged free-crop edges with nearby image edges in screen coordinates. */
import { Motion } from '../../theme';
import type { CropEdgeLines, NormalizedCrop } from '../../types';
import { MIN_CROP_FRAC, type Box, type DragMode } from './cropMath';

export interface CropGuide {
  position: number;
  snapped: boolean;
}

export interface CropGuides {
  x: CropGuide | null;
  y: CropGuide | null;
}

export const NO_CROP_GUIDES: CropGuides = { x: null, y: null };

function chooseGuide(
  candidates: number[],
  position: number,
  lower: number,
  upper: number,
  size: number,
  previous: CropGuide | null,
): CropGuide | null {
  if (size <= 0) return null;
  const inRange = (at: number) => at >= lower && at <= upper;
  const distance = (at: number) => Math.abs(at - position) * size;
  if (previous?.snapped && inRange(previous.position) && candidates.includes(previous.position)
    && distance(previous.position) <= Motion.cropSnapReleaseDistance) return previous;
  let nearest: number | null = null;
  let nearestDistance: number = Motion.cropGuideDistance;
  for (const candidate of candidates) {
    const gap = distance(candidate);
    if (inRange(candidate) && gap < nearestDistance) {
      nearest = candidate;
      nearestDistance = gap;
    }
  }
  return nearest === null ? null : { position: nearest, snapped: nearestDistance <= Motion.cropSnapDistance };
}

export function isCropHandle(mode: DragMode): boolean {
  return mode !== 'NONE' && mode !== 'MOVE_CROP' && mode !== 'PAN_VIEW' && mode !== 'PINCH_VIEW';
}

export function snapCropEdges(
  crop: NormalizedCrop,
  mode: DragMode,
  lines: CropEdgeLines | null,
  size: Pick<Box, 'width' | 'height'>,
  previous: CropGuides,
): { crop: NormalizedCrop; guides: CropGuides; latched: boolean } {
  if (!lines || !isCropHandle(mode)) return { crop, guides: NO_CROP_GUIDES, latched: false };
  const { x, y, width, height } = crop;
  const right = x + width;
  const bottom = y + height;
  const leftHandle = mode.includes('L');
  const topHandle = mode.includes('T');
  const sx = leftHandle
    ? chooseGuide(lines.x, x, 0, right - MIN_CROP_FRAC, size.width, previous.x)
    : mode.includes('R') ? chooseGuide(lines.x, right, x + MIN_CROP_FRAC, 1, size.width, previous.x) : null;
  const sy = topHandle
    ? chooseGuide(lines.y, y, 0, bottom - MIN_CROP_FRAC, size.height, previous.y)
    : mode.includes('B') ? chooseGuide(lines.y, bottom, y + MIN_CROP_FRAC, 1, size.height, previous.y) : null;
  const left = sx?.snapped && leftHandle ? sx.position : x;
  const top = sy?.snapped && topHandle ? sy.position : y;
  const latched = (next: CropGuide | null, old: CropGuide | null) =>
    Boolean(next?.snapped && (!old?.snapped || next.position !== old.position));
  return {
    crop: sx?.snapped || sy?.snapped ? {
      x: left,
      y: top,
      width: (sx?.snapped && !leftHandle ? sx.position : right) - left,
      height: (sy?.snapped && !topHandle ? sy.position : bottom) - top,
    } : crop,
    guides: { x: sx, y: sy },
    latched: latched(sx, previous.x) || latched(sy, previous.y),
  };
}
