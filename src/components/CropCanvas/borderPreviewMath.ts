/** Deterministic wobbly rounded-rectangle paths for the two strokes of a scribbled outline. */
import type { Box } from './cropMath';

export function roughOutlinePath(box: Box, radius: number, width: number, seed: number): string {
  const r = Math.min(Math.max(0, radius), box.width / 2, box.height / 2);
  const step = Math.max(2, width * 1.4);
  const points: { x: number; y: number }[] = [];
  let random = seed;
  const jitter = () => {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    return (random / 4294967296 - 0.5) * width * 0.44;
  };
  const point = (x: number, y: number) => points.push({ x: x + jitter(), y: y + jitter() });
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    const count = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let i = 0; i < count; i++) point(x1 + (x2 - x1) * i / count, y1 + (y2 - y1) * i / count);
  };
  const corner = (x: number, y: number, angle: number) => {
    const count = Math.max(1, Math.ceil(Math.PI / 2 * r / step));
    for (let i = 0; i < count; i++) {
      const a = angle + Math.PI / 2 * i / count;
      point(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
  };
  const { left, top } = box;
  const right = left + box.width;
  const bottom = top + box.height;
  line(left + r, top, right - r, top);
  corner(right - r, top + r, -Math.PI / 2);
  line(right, top + r, right, bottom - r);
  corner(right - r, bottom - r, 0);
  line(right - r, bottom, left + r, bottom);
  corner(left + r, bottom - r, Math.PI / 2);
  line(left, bottom - r, left, top + r);
  corner(left + r, top + r, Math.PI);
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ') + ' Z';
}
