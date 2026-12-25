/**
 * Tempo and volume that change over the clip ("Kurven", #420): the value at a moment, and when each
 * moment plays in the sticker. Twin of SettingCurve.kt, with the same test values. No React.
 */
import type { CurvePoint } from '../../../types';

export type { CurvePoint };

/** tempo eases on a logarithmic scale (0.5× is as far from 1× as 2×), volume straight. */
export type CurveKind = 'tempo' | 'volume';

export const MIN_TEMPO = 0.25;
export const MAX_TEMPO = 4;
/** Pieces between two points; SettingCurve.kt has the same number, so both give the same times. */
const STEPS = 48;

/** Value at [ms]: outside the points the nearest one holds, without points [base]. */
export function valueAt(kind: CurveKind, points: CurvePoint[], base: number, ms: number): number {
  const first = points[0];
  if (!first) return base;
  const i = points.findLastIndex((p) => p.ms <= ms);
  if (i < 0) return first.value;
  const from = points[i]!;
  const to = points[i + 1];
  if (!to || from.hard) return from.value;
  const t = (ms - from.ms) / Math.max(0.001, to.ms - from.ms);
  const u = t * t * (3 - 2 * t);
  return kind === 'tempo'
    ? 2 ** (Math.log2(from.value) * (1 - u) + Math.log2(to.value) * u)
    : from.value * (1 - u) + to.value * u;
}

/** When each moment of the trimmed range plays in the sticker. */
export interface TimeMap {
  startMs: number;
  endMs: number;
  /** Length in the sticker, one way (ms). */
  totalMs: number;
  /** Mean tempo of the range. */
  speed: number;
  /** Tempo at a moment of the clip. */
  tempoAt: (ms: number) => number;
  /** Sticker time (ms) at which a moment of the clip shows. */
  playedAt: (ms: number) => number;
  /** Moment of the clip (ms) that shows at a time of the sticker. */
  sourceAt: (playedMs: number) => number;
}

function between(from: number[], to: number[], value: number): number {
  const end = from.length - 1;
  if (value <= from[0]!) return to[0]!;
  if (value >= from[end]!) return to[end]!;
  let low = 0;
  let high = end;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (from[mid]! <= value) low = mid;
    else high = mid;
  }
  const span = from[high]! - from[low]!;
  return span <= 0 ? to[low]! : to[low]! + ((value - from[low]!) / span) * (to[high]! - to[low]!);
}

export function timeMap(points: CurvePoint[], base: number, startMs: number, endMs: number): TimeMap {
  const clamp = (v: number) => Math.min(MAX_TEMPO, Math.max(MIN_TEMPO, v));
  const safe = points.map((p) => ({ ...p, value: clamp(p.value) }));
  const tempoAt = (ms: number) => valueAt('tempo', safe, clamp(base), ms);
  const end = Math.max(startMs, endMs);
  const edges = [startMs, ...safe.map((p) => p.ms).filter((ms) => ms > startMs && ms < end), end];
  const source = [startMs];
  const played = [0];
  for (let e = 1; e < edges.length; e++) {
    const step = (edges[e]! - edges[e - 1]!) / STEPS;
    for (let i = 0; i < STEPS; i++) {
      source.push(edges[e - 1]! + (i + 1) * step);
      played.push(played[played.length - 1]! + step / tempoAt(edges[e - 1]! + (i + 0.5) * step));
    }
  }
  const totalMs = played[played.length - 1]!;
  return {
    startMs,
    endMs: end,
    totalMs,
    speed: totalMs > 0 ? (end - startMs) / totalMs : clamp(base),
    tempoAt,
    playedAt: (ms) => between(source, played, ms),
    sourceAt: (ms) => between(played, source, ms),
  };
}
