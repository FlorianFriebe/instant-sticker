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
