/** Pure helpers for "Freistellen" (no React): which subject was tapped, what is kept, which strokes are new. */
import type { CutoutSubject, NormalizedCrop, SubjectCutoutResult } from '../../../types';

export interface Point { x: number; y: number }

/** Subjects of a result; one from before single subjects counts as one that covers the whole picture. */
export function subjectsOf(found: SubjectCutoutResult | null): CutoutSubject[] {
  if (!found) return [];
  if (found.subjects && found.subjects.length > 0) return found.subjects;
  return [{ cutoutUri: found.cutoutUri, x: 0, y: 0, width: 1, height: 1, contour: [] }];
}

export function allOf(subjects: readonly CutoutSubject[]): number[] {
  return subjects.map((_, i) => i);
}

/** True when `p` lies inside the closed line (x,y pairs). */
export function isInside(contour: readonly number[], p: Point): boolean {
  let inside = false;
  const n = Math.floor(contour.length / 2);
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const ax = contour[2 * i]!, ay = contour[2 * i + 1]!, bx = contour[2 * j]!, by = contour[2 * j + 1]!;
    if (ay > p.y !== by > p.y && p.x < ((bx - ax) * (p.y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** Subject under a tap (the smallest one, when they overlap), or -1. */
export function hitSubject(subjects: readonly CutoutSubject[], p: Point): number {
  let hit = -1;
  subjects.forEach((s, i) => {
    if (!isInside(s.contour, p)) return;
    const best = subjects[hit];
    if (!best || s.width * s.height < best.width * best.height) hit = i;
  });
  return hit;
}

/** Takes subject `i` in or out, in a fixed order. */
export function toggled(chosen: readonly number[], i: number): number[] {
  return chosen.includes(i) ? chosen.filter((c) => c !== i) : [...chosen, i].sort((a, b) => a - b);
}

/** Box around the kept subjects with a little room, or null when there is none. */
export function boxOf(subjects: readonly CutoutSubject[], chosen: readonly number[]): NormalizedCrop | null {
  const kept = chosen.flatMap((i) => subjects[i] ?? []);
  if (kept.length === 0) return null;
  const l = Math.min(...kept.map((s) => s.x));
  const t = Math.min(...kept.map((s) => s.y));
  const r = Math.max(...kept.map((s) => s.x + s.width));
  const b = Math.max(...kept.map((s) => s.y + s.height));
  const pad = Math.max(r - l, b - t) * ROOM;
  const x = Math.max(0, l - pad);
  const y = Math.max(0, t - pad);
  return { x, y, width: Math.min(1, r + pad) - x, height: Math.min(1, b + pad) - y };
}

/** Same share as `CutoutGeometry.padded` in Kotlin. */
const ROOM = 0.06;

export function centerOf(box: NormalizedCrop | null): Point | null {
  return box && { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Strokes of `all` that the shown picture (made with `baked`) does not have yet. */
export function pendingStrokes(all: readonly number[], baked: readonly number[]): number[] {
  if (baked.length > all.length || baked.some((id, i) => all[i] !== id)) return [];
  return all.slice(baked.length);
}

/** Points need no more digits than a big photo has pixels; keeps drafts and undo steps small. */
export function roundedPoints(points: readonly number[]): number[] {
  return points.map((v) => Math.round(v * 1e4) / 1e4);
}

/** Label of the big button. */
export function cutLabel(count: number): string {
  if (count === 2) return 'Beide Motive ausschneiden';
  return count > 2 ? 'Alle Motive ausschneiden' : 'Motiv ausschneiden';
}
