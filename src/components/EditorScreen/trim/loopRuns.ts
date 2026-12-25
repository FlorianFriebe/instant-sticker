/** The runs of a looping GIF on the timeline ("1 Durchlauf"): where each one lies and which are chosen. No React. */
import type { LoopRange } from '../../../types';
import { MAX_CLIP_MS } from './trimMath';

/** Handles this close to a run count as set to it. */
const TOLERANCE_MS = 6;
/** The last run may end a little after the recording. */
const END_TOLERANCE_MS = 20;
/** "1×", "2×", "3×". */
export const RUN_COUNTS = [1, 2, 3] as const;

const periodOf = (loop: LoopRange) => loop.endMs - loop.startMs;

/** Every whole run in the media, starting with the one that was found. */
export function runsIn(loop: LoopRange, durationMs: number): LoopRange[] {
  const period = periodOf(loop);
  if (period <= 0) return [];
  const count = Math.floor((durationMs - loop.startMs + END_TOLERANCE_MS) / period);
  return Array.from({ length: Math.max(1, count) }, (_, i) => ({
    startMs: loop.startMs + i * period,
    endMs: Math.min(Math.max(durationMs, loop.endMs), loop.startMs + (i + 1) * period),
  }));
}

/** Whether [count] runs in a row exist and fit into a sticker. */
export function canTake(runs: LoopRange[], count: number): boolean {
  const first = runs[0];
  return first !== undefined && runs.length >= count && periodOf(first) * count <= MAX_CLIP_MS;
}

/** The range of [count] runs from number [index] on; moves back when too few follow. */
export function takeRuns(runs: LoopRange[], index: number, count: number): LoopRange | null {
  if (!canTake(runs, count)) return null;
  const from = Math.max(0, Math.min(index, runs.length - count));
  return { startMs: runs[from]!.startMs, endMs: runs[from + count - 1]!.endMs };
}

/** Which runs the handles take in exactly, or null. */
export function chosenRuns(runs: LoopRange[], startMs: number, endMs: number): { index: number; count: number } | null {
  const index = runs.findIndex((r) => Math.abs(r.startMs - startMs) <= TOLERANCE_MS);
  const last = runs.findIndex((r) => Math.abs(r.endMs - endMs) <= TOLERANCE_MS);
  return index >= 0 && last >= index ? { index, count: last - index + 1 } : null;
}

/** The run a moment of the video belongs to (the nearest one outside of all). */
export function runAt(runs: LoopRange[], ms: number): number {
  const after = runs.findIndex((r) => ms < r.endMs);
  return after < 0 ? Math.max(0, runs.length - 1) : after;
}
