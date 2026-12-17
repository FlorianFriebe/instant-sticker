/** Places a crop loupe away from the finger and inside the visible canvas. */
import { LoupeLayout, Motion, Space } from '../../theme';
import type { Box, DragMode } from './cropMath';

export interface LoupePoint { x: number; y: number }

export function placeLoupe(point: LoupePoint, viewport: Pick<Box, 'width' | 'height'>, size: number): LoupePoint {
  'worklet';
  const { x, y } = point;
  const margin = Space.xs;
  const gap = LoupeLayout.cropGap;
  const maxX = Math.max(margin, viewport.width - size - margin);
  const maxY = Math.max(margin, viewport.height - size - margin);
  const above = y - size - gap;
  const below = y + gap;
  if (above >= margin || below <= maxY) {
    return { x: Math.max(margin, Math.min(maxX, x - size / 2)), y: Math.min(maxY, above >= margin ? above : below) };
  }
  const left = x - size - gap;
  const right = x + gap;
  return {
    x: Math.max(margin, Math.min(maxX, right <= maxX ? right : left)),
    y: Math.max(margin, Math.min(maxY, y - size / 2)),
  };
}

export function magnifyBox(box: Box): Box {
  const zoom = LoupeLayout.cropScale;
  return { left: box.left * zoom, top: box.top * zoom, width: box.width * zoom, height: box.height * zoom };
}

export interface LoupeTap { mode: DragMode; point: LoupePoint; at: number }

export function isLoupeDoubleTap(previous: LoupeTap | null, mode: DragMode, point: LoupePoint, now: number): boolean {
  return previous !== null && previous.mode === mode && now - previous.at <= Motion.doubleTapMs
    && Math.hypot(point.x - previous.point.x, point.y - previous.point.y) <= Motion.cropLoupeTapDistance;
}
