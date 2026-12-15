/** "Trimmen → Frames": pure helpers for taking frames out and showing them longer (by start time). */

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
