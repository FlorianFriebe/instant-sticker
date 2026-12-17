/** Math for aligning a line drawn on a photo to its nearest horizontal or vertical axis. */
export interface HorizonPoint { x: number; y: number }
export type HorizonAxis = 'horizontal' | 'vertical';

export function horizonCorrection(a: HorizonPoint, b: HorizonPoint, width: number, height: number, axis: HorizonAxis): number {
  const angle = Math.atan2((b.y - a.y) * height, (b.x - a.x) * width) * 180 / Math.PI;
  const target = axis === 'horizontal' ? 0 : 90;
  return ((target - angle + 270) % 180) - 90;
}

export function rotateHorizonPoint(point: HorizonPoint, width: number, height: number, degrees: number, nextWidth: number, nextHeight: number): HorizonPoint {
  const rad = degrees * Math.PI / 180;
  const x = (point.x - 0.5) * width;
  const y = (point.y - 0.5) * height;
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  return {
    x: clamp(0.5 + (x * Math.cos(rad) - y * Math.sin(rad)) / nextWidth),
    y: clamp(0.5 + (x * Math.sin(rad) + y * Math.cos(rad)) / nextHeight),
  };
}

/** Hit testing in screen pixels, with endpoints taking priority over the line. */
export function horizonHit(points: HorizonPoint[], point: HorizonPoint, width: number, height: number, target: number, lineTarget: number): 'start' | 'end' | 'line' | 'new' {
  const [a, b] = points;
  if (!a || !b) return 'new';
  const dx = (b.x - a.x) * width;
  const dy = (b.y - a.y) * height;
  const x = (point.x - a.x) * width;
  const y = (point.y - a.y) * height;
  const first = Math.hypot(x, y);
  const last = Math.hypot(x - dx, y - dy);
  if (Math.min(first, last) <= target / 2) return first <= last ? 'start' : 'end';
  const t = (x * dx + y * dy) / (dx * dx + dy * dy);
  return t >= 0 && t <= 1 && Math.hypot(x - t * dx, y - t * dy) <= lineTarget ? 'line' : 'new';
}

/** A horizon line must span a minimum distance in screen coordinates. */
export function validHorizon(points: HorizonPoint[], width: number, height: number, minimum: number): boolean {
  const [a, b] = points;
  return !!a && !!b && Math.hypot((a.x - b.x) * width, (a.y - b.y) * height) >= minimum;
}
