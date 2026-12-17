/** Deterministic wobbly rounded-rectangle paths for the two strokes of a scribbled outline. */
import type { CornerRadii } from '../../types';
import { uniformRadii } from '../EditorScreen/crop/cornerRoundingMath';
import type { Box } from './cropMath';

export function roughOutlinePath(box: Box, radius: number | CornerRadii, width: number, seed: number): string {
  const values = typeof radius === 'number' ? uniformRadii(radius) : radius;
  const clamp = (r: number) => Math.min(Math.max(0, r), box.width / 2, box.height / 2);
  const [tl, tr, br, bl] = [clamp(values[0]), clamp(values[1]), clamp(values[2]), clamp(values[3])];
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
  const corner = (x: number, y: number, angle: number, r: number) => {
    const count = Math.max(1, Math.ceil(Math.PI / 2 * r / step));
    for (let i = 0; i < count; i++) {
      const a = angle + Math.PI / 2 * i / count;
      point(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
  };
  const { left, top } = box;
  const right = left + box.width;
  const bottom = top + box.height;
  line(left + tl, top, right - tr, top);
  corner(right - tr, top + tr, -Math.PI / 2, tr);
  line(right, top + tr, right, bottom - br);
  corner(right - br, bottom - br, 0, br);
  line(right - br, bottom, left + bl, bottom);
  corner(left + bl, bottom - bl, Math.PI / 2, bl);
  line(left, bottom - bl, left, top + tl);
  corner(left + tl, top + tl, Math.PI, tl);
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ') + ' Z';
}

/** SVG outline of a rectangle with independently rounded corners. */
export function roundedOutlinePath(box: Box, radii: CornerRadii): string {
  const [tl, tr, br, bl] = radii;
  const { left: x, top: y } = box;
  const right = x + box.width;
  const bottom = y + box.height;
  return `M${x + tl} ${y}H${right - tr}A${tr} ${tr} 0 0 1 ${right} ${y + tr}V${bottom - br}A${br} ${br} 0 0 1 ${right - br} ${bottom}H${x + bl}A${bl} ${bl} 0 0 1 ${x} ${bottom - bl}V${y + tl}A${tl} ${tl} 0 0 1 ${x + tl} ${y}Z`;
}
