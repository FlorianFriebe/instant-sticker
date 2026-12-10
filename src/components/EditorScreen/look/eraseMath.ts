/**
 * "Stift → Radierer" on the drawn lines (pure, tested). "Strich" takes away every whole line the
 * eraser touches; "Fläche" cuts the lines where the eraser went, like rubbing out pixels.
 * Points are normalized to the image (x by width, y by height), widths to its long side, so
 * `aspect` (width / height) turns them into one common unit before measuring distances.
 */
import type { PaintStroke } from '../../../types';

export type EraserMode = 'stroke' | 'area';

interface Pt {
  x: number;
  y: number;
}

/** Points in long-side units, so x and y distances compare. */
function toPts(points: number[], aspect: number): Pt[] {
  const sx = aspect >= 1 ? 1 : aspect;
  const sy = aspect >= 1 ? 1 / aspect : 1;
  const out: Pt[] = [];
  for (let i = 0; i + 1 < points.length; i += 2) out.push({ x: points[i]! * sx, y: points[i + 1]! * sy });
  return out;
}

function segDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Shortest distance from a point to a polyline (one point = a dot). */
function pathDist(p: Pt, path: Pt[]): number {
  if (path.length === 1) return Math.hypot(p.x - path[0]!.x, p.y - path[0]!.y);
  let best = Infinity;
  for (let i = 1; i < path.length; i++) best = Math.min(best, segDist(p, path[i - 1]!, path[i]!));
  return best;
}

/** Points along a polyline no further apart than `step`, the corners kept. */
function densify(path: Pt[], step: number): Pt[] {
  if (path.length < 2) return path;
  const out: Pt[] = [path[0]!];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!;
    const b = path[i]!;
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step));
    for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  }
  return out;
}

/** Does the eraser path (with its width) touch the stroke anywhere? */
function touches(stroke: PaintStroke, eraser: Pt[], eraserWidth: number, aspect: number): boolean {
  const line = toPts(stroke.points, aspect);
  if (line.length === 0 || eraser.length === 0) return false;
  const reach = eraserWidth / 2 + stroke.width / 2;
  const dense = densify(eraser, Math.max(reach / 2, 1e-4));
  return dense.some((p) => pathDist(p, line) <= reach);
}

/** "Strich": the indices of all lines the eraser touched. */
export function strokesHitBy(strokes: PaintStroke[], eraser: PaintStroke, aspect: number): number[] {
  const path = toPts(eraser.points, aspect);
  const hit: number[] = [];
  strokes.forEach((s, i) => {
    if (touches(s, path, eraser.width, aspect)) hit.push(i);
  });
  return hit;
}

/**
 * "Fläche": every line loses the part inside the eraser's path. A line's points closer than
 * eraser radius + its own half width are dropped, so its round ends stay outside the rubbed
 * area; what is left splits into separate lines. Lines the eraser misses stay as they are.
 */
export function eraseArea(strokes: PaintStroke[], eraser: PaintStroke, aspect: number): PaintStroke[] {
  const path = toPts(eraser.points, aspect);
  if (path.length === 0) return strokes;
  const sx = aspect >= 1 ? 1 : aspect;
  const sy = aspect >= 1 ? 1 / aspect : 1;
  const out: PaintStroke[] = [];
  for (const s of strokes) {
    if (!touches(s, path, eraser.width, aspect)) {
      out.push(s);
      continue;
    }
    const reach = eraser.width / 2 + s.width / 2;
    const dense = densify(toPts(s.points, aspect), Math.max(Math.min(s.width, eraser.width) / 3, 1e-4));
    let run: number[] = [];
    const flush = () => {
      if (run.length >= 4) out.push({ ...s, points: run });
      run = [];
    };
    for (const p of dense) {
      if (pathDist(p, path) < reach) flush();
      else run.push(p.x / sx, p.y / sy);
    }
    flush();
  }
  return out;
}
