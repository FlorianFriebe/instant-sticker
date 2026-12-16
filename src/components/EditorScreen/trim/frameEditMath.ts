/** "Trimmen → Frames": pure helpers for taking frames out and showing them longer (by start time). */
import type { FrameDurationEdit, FrameDurationFactor } from '../../../types';

/** Restores an all-dropped selection, or drops it if at least two available frames stay. */
export function changeFrameDrops(drops: number[], selection: number[], available: number[]): number[] {
  if (!selection.length) return drops;
  const selected = new Set(selection);
  if (selection.every((atMs) => drops.includes(atMs))) return drops.filter((atMs) => !selected.has(atMs));
  const removed = new Set([...drops, ...selection]);
  return available.filter((atMs) => !removed.has(atMs)).length >= 2 ? [...removed].sort((a, b) => a - b) : drops;
}

/** Stores only overrides; 1× restores the unmodified duration. */
export function changeFrameFactors(factors: FrameDurationEdit[], selection: number[], factor: FrameDurationFactor): FrameDurationEdit[] {
  const selected = new Set(selection);
  const next = factors.filter(({ atMs }) => !selected.has(atMs));
  if (factor !== 1) next.push(...selection.map((atMs) => ({ atMs, factor })));
  return next.sort((a, b) => a.atMs - b.atMs);
}

export type FrameMark = 'normal' | 'drop' | 'hold';

/** Adds `atMs` to the list, or takes it out when it is there. */
export function toggleTime(list: number[], atMs: number): number[] {
  return list.includes(atMs) ? list.filter((t) => t !== atMs) : [...list, atMs].sort((a, b) => a - b);
}

/** What happens to the frame starting at `atMs`. */
export function markOf(atMs: number, drops: number[], holds: number[]): FrameMark {
  if (drops.includes(atMs)) return 'drop';
  if (holds.includes(atMs)) return 'hold';
  return 'normal';
}

/** Index after a ‹ (-1) or › (+1) step, kept inside the strip. */
export function stepIndex(index: number, dir: -1 | 1, count: number): number {
  if (count <= 0) return 0;
  return Math.min(count - 1, Math.max(0, index + dir));
}

/** Can the frame at `atMs` be taken out? Not the last frames still shown (at least 2 stay). */
export function canDrop(atMs: number, times: number[], drops: number[]): boolean {
  if (drops.includes(atMs)) return true;
  return times.filter((t) => !drops.includes(t)).length > 2;
}

/** Edits that still name a frame of the strip (after the range changed, old ones fall away). */
export function keepKnown(list: number[], times: number[]): number[] {
  const known = new Set(times);
  return list.filter((t) => known.has(t));
}

/** "Frame 3 von 24 · 2 weg" */
export function frameLabel(index: number, count: number, drops: number): string {
  const base = `Frame ${Math.min(index + 1, count)} von ${count}`;
  return drops > 0 ? `${base} · ${drops} weg` : base;
}

/**
 * Status of "Trimmen → Frames" in the time line under the film strip: the chosen frame
 * ("Frame 2 von 24"), or how many are chosen, plus how many frames are left out.
 */
export function frameStatus(times: number[], shown: number[], drops: number[]): string {
  const dropped = drops.filter((atMs) => times.includes(atMs)).length;
  if (shown.length === 1) return frameLabel(Math.max(0, times.indexOf(shown[0]!)), times.length, dropped);
  const base = shown.length === 0 ? 'Kein Frame gewählt' : `${shown.length} Frames gewählt`;
  return dropped > 0 ? `${base} · ${dropped} weg` : base;
}
