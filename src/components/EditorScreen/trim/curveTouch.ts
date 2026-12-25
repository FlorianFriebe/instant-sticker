/**
 * Points of the curve view under the finger (#420): where a value sits on its track, which point is
 * hit, and how points are set, moved and switched between "Kurve" and "Hart". No React.
 */
import { TrimLayout } from '../../../theme';
import { type CurveKind, type CurvePoint, MAX_TEMPO, MIN_TEMPO } from './curveMath';

/** Points of one curve never come closer than this. */
export const MIN_GAP_MS = 80;
const TEMPO_STOPS = [0.5, 1, 2];
/** How near (octaves / percent) a dragged value jumps onto a stop. */
const TEMPO_MAGNET = 0.13;
const VOLUME_MAGNET = 9;
/** Free room above and below the line, so a point at the edge stays whole. */
const PAD = 7;
export const MAX_VOLUME = 200;

/** Curve view's axis: the trimmed range across the strip, with a little room at both ends. */
export interface CurveAxis {
  startMs: number;
  endMs: number;
  width: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const usable = (axis: CurveAxis) => Math.max(1, axis.width - 2 * TrimLayout.curveInset);

export const xOf = (axis: CurveAxis, ms: number) =>
  TrimLayout.curveInset + ((ms - axis.startMs) / Math.max(1, axis.endMs - axis.startMs)) * usable(axis);

export const msOf = (axis: CurveAxis, x: number) =>
  clamp(axis.startMs + ((x - TrimLayout.curveInset) / usable(axis)) * (axis.endMs - axis.startMs), axis.startMs, axis.endMs);

/** Height of a value inside a track [height] high (0 = top). */
export function yOf(kind: CurveKind, value: number, height: number): number {
  const share = kind === 'tempo' ? (Math.log2(value) + 2) / 4 : value / MAX_VOLUME;
  return height - PAD - share * (height - 2 * PAD);
}

/** Value at a height, on a stop when near one: 0,5×, 1×, 2× or 100 %. */
export function valueOf(kind: CurveKind, y: number, height: number): number {
  const share = clamp((height - PAD - y) / (height - 2 * PAD), 0, 1);
  if (kind === 'tempo') {
    const octave = share * 4 - 2;
    const stop = TEMPO_STOPS.find((s) => Math.abs(Math.log2(s) - octave) < TEMPO_MAGNET);
    return stop ?? clamp(Math.round(2 ** octave * 20) / 20, MIN_TEMPO, MAX_TEMPO);
  }
  const volume = share * MAX_VOLUME;
  return Math.abs(volume - 100) < VOLUME_MAGNET ? 100 : Math.round(volume / 5) * 5;
}

export const isStop = (kind: CurveKind, value: number) => (kind === 'tempo' ? TEMPO_STOPS.includes(value) : value === 100);

/** Index of the point under the finger, or null. */
export function hitPoint(kind: CurveKind, points: CurvePoint[], axis: CurveAxis, height: number, x: number, y: number): number | null {
  let best: number | null = null;
  let nearest: number = TrimLayout.curveGrab;
  points.forEach((p, i) => {
    if (p.ms < axis.startMs || p.ms > axis.endMs) return;
    const distance = Math.hypot(xOf(axis, p.ms) - x, yOf(kind, p.value, height) - y);
    if (distance < nearest) {
      nearest = distance;
      best = i;
    }
  });
  return best;
}

/** Room for the point at [index] between its neighbours, inside the range; null when there is none. */
function room(before: CurvePoint | undefined, after: CurvePoint | undefined, axis: CurveAxis): [number, number] | null {
  const lo = Math.max(axis.startMs, before ? before.ms + MIN_GAP_MS : -Infinity);
  const hi = Math.min(axis.endMs, after ? after.ms - MIN_GAP_MS : Infinity);
  return lo <= hi ? [lo, hi] : null;
}

/** A new round point; null when the neighbours leave no room for it. */
export function addPoint(points: CurvePoint[], axis: CurveAxis, ms: number, value: number): { points: CurvePoint[]; index: number } | null {
  const index = points.filter((p) => p.ms <= ms).length;
  const span = room(points[index - 1], points[index], axis);
  if (!span) return null;
  const point: CurvePoint = { ms: Math.round(clamp(ms, ...span)), value };
  return { points: [...points.slice(0, index), point, ...points.slice(index)], index };
}

export function movePoint(points: CurvePoint[], index: number, axis: CurveAxis, ms: number, value: number): CurvePoint[] {
  const span = room(points[index - 1], points[index + 1], axis);
  return points.map((p, i) => (i === index ? { ...p, ms: span ? Math.round(clamp(ms, ...span)) : p.ms, value } : p));
}

/** "Kurve" ↔ "Hart". */
export const switchPoint = (points: CurvePoint[], index: number): CurvePoint[] =>
  points.map((p, i) => {
    if (i !== index) return p;
    return p.hard ? { ms: p.ms, value: p.value } : { ...p, hard: true };
  });

export const setPointValue = (points: CurvePoint[], index: number, value: number): CurvePoint[] =>
  points.map((p, i) => (i === index ? { ...p, value } : p));
