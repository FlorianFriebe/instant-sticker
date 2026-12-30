/**
 * Where the sound sits under the video in "Trimmen" (#344): which part of the sound plays for the
 * trimmed range, how far it may slide, and how the waveform lines up with the filmstrip. No React.
 */

/** Shortest sound part worth keeping (ms). */
export const MIN_SOUND_MS = 300;
/** The sound may slide until only this much of it still overlaps the video (ms). */
const MIN_OVERLAP_MS = 200;
/** WhatsApp plays at most 10 s of sound. */
export const MAX_SOUND_MS = 10_000;

export interface SoundPlacement {
  /** Video time (ms) where the sound's own time 0 lies; 0 = the video's own sound. */
  shiftMs: number;
  /** Linked (chain closed): the sound plays exactly under the trimmed video range. */
  linked: boolean;
  /** Unlinked only: the part of the video (ms) the sound plays under, its handles. */
  fromMs: number;
  toMs: number;
  /** Own tempo of the sound, set by "Einpassen" (2 = half as long); missing = 1. */
  tempo?: number;
}

/** "Einpassen" changes the tempo at most this much; beyond, speech falls apart. */
const MIN_TEMPO = 0.5;
const MAX_TEMPO = 2;
/** Closer than this the sound is as long as the picture. */
const FIT_TOLERANCE_MS = 20;

/** How long the whole sound runs at its own tempo. */
export const soundLengthMs = (p: SoundPlacement, soundDurationMs: number) => soundDurationMs / (p.tempo ?? 1);

/** "Einpassen": the whole sound right under the picture's range, its tempo chosen to fill it. */
export function fitPlacement(soundDurationMs: number, trimStartMs: number, trimEndMs: number): SoundPlacement {
  const range = Math.max(1, trimEndMs - trimStartMs);
  const tempo = Math.min(MAX_TEMPO, Math.max(MIN_TEMPO, soundDurationMs / range));
  return { ...startPlacement(false, trimStartMs, trimEndMs), tempo };
}

/** Whether "Einpassen" would change anything. */
export function canFit(p: SoundPlacement, soundDurationMs: number, trimStartMs: number, trimEndMs: number): boolean {
  if (soundDurationMs <= 0) return false;
  const fitted = fitPlacement(soundDurationMs, trimStartMs, trimEndMs);
  const off = Math.abs(soundLengthMs(p, soundDurationMs) - soundLengthMs(fitted, soundDurationMs));
  return off > FIT_TOLERANCE_MS || Math.abs(p.shiftMs - fitted.shiftMs) > FIT_TOLERANCE_MS;
}

/** The part of the sound to build, in the sound's own time, and the silence before it. */
export interface SoundSegment {
  startMs: number;
  endMs: number;
  /** Silence before the sound starts, in video time (unlinked sound starting later). */
  padMs: number;
}

/** Part of the sound under the video range [trimStartMs, trimEndMs]; null when none plays. */
export function soundSegment(
  p: SoundPlacement,
  trimStartMs: number,
  trimEndMs: number,
  soundDurationMs: number
): SoundSegment | null {
  const from = p.linked ? trimStartMs : Math.max(trimStartMs, p.fromMs);
  const to = Math.min(p.linked ? trimEndMs : Math.min(trimEndMs, p.toMs), from + MAX_SOUND_MS);
  let startMs = from - p.shiftMs;
  let padMs = from - trimStartMs;
  if (startMs < 0) {
    padMs -= startMs;
    startMs = 0;
  }
  const endMs = Math.min(soundLengthMs(p, soundDurationMs), to - p.shiftMs);
  if (endMs - startMs < MIN_SOUND_MS / 3) return null;
  const tempo = p.tempo ?? 1;
  return { startMs: Math.round(startMs * tempo), endMs: Math.round(endMs * tempo), padMs: Math.max(0, Math.round(padMs)) };
}

/** Shift kept so at least a little of the sound stays under the video. */
export function clampShift(shiftMs: number, soundDurationMs: number, videoDurationMs: number): number {
  const lo = -(soundDurationMs - MIN_OVERLAP_MS);
  const hi = videoDurationMs - MIN_OVERLAP_MS;
  return Math.round(Math.min(hi, Math.max(lo, shiftMs)));
}

/** Unlinked sound: slides under its window, which it always keeps filled (a shorter one stays inside it). */
export function slideInWindow(p: SoundPlacement, shiftMs: number, soundDurationMs: number): SoundPlacement {
  const atEnd = p.toMs - soundDurationMs;
  const lo = Math.min(p.fromMs, atEnd);
  const hi = Math.max(p.fromMs, atEnd);
  return { ...p, shiftMs: Math.round(Math.min(hi, Math.max(lo, shiftMs))) };
}

/** A range of the video in ms. */
export interface TrimRange {
  startMs: number;
  endMs: number;
}

/** Handles this close to the clip's edge move along with it. */
const EDGE_TOLERANCE_MS = 1;

/** The clip was trimmed: the unlinked sound stays inside it, and an edge that lay on the clip's edge follows it. */
export function followTrim(p: SoundPlacement, before: TrimRange, after: TrimRange, soundDurationMs: number): SoundPlacement {
  if (p.linked) return p;
  const atStart = Math.abs(p.fromMs - before.startMs) <= EDGE_TOLERANCE_MS;
  const atEnd = Math.abs(p.toMs - before.endMs) <= EDGE_TOLERANCE_MS;
  const fromMs = atStart ? after.startMs : Math.min(Math.max(p.fromMs, after.startMs), after.endMs - MIN_SOUND_MS);
  const toMs = atEnd ? after.endMs : Math.max(Math.min(p.toMs, after.endMs), fromMs + MIN_SOUND_MS);
  const inside = { ...p, fromMs: Math.min(fromMs, toMs - MIN_SOUND_MS), toMs };
  return soundDurationMs > 0 ? slideInWindow(inside, p.shiftMs, soundDurationMs) : inside;
}

/** Placement for a newly chosen sound: the video's own sound at 0, anything else starting at the range start. */
export function startPlacement(own: boolean, trimStartMs: number, trimEndMs: number): SoundPlacement {
  return { shiftMs: own ? 0 : trimStartMs, linked: true, fromMs: trimStartMs, toMs: trimEndMs };
}

/** Opens the chain: its handles start on the video's range. */
export function unlink(p: SoundPlacement, trimStartMs: number, trimEndMs: number): SoundPlacement {
  return { ...p, linked: false, fromMs: trimStartMs, toMs: trimEndMs };
}

/** Moves one handle of the unlinked sound (kept inside [minMs, maxMs], at least MIN_SOUND_MS apart). */
export function moveSoundEdge(
  p: SoundPlacement,
  edge: 'start' | 'end',
  ms: number,
  maxMs: number,
  maxLengthMs = Infinity,
  minMs = 0
): SoundPlacement {
  if (edge === 'start') {
    const fromMs = Math.max(minMs, p.toMs - maxLengthMs, Math.min(ms, p.toMs - MIN_SOUND_MS));
    return { ...p, fromMs: Math.round(fromMs) };
  }
  const toMs = Math.min(maxMs, p.fromMs + maxLengthMs, Math.max(ms, p.fromMs + MIN_SOUND_MS));
  return { ...p, toMs: Math.round(toMs) };
}

/** Still image (#346): the first 10 s of a sound as the part that plays. */
export function stillWindow(soundDurationMs: number): SoundPlacement {
  return { shiftMs: 0, linked: true, fromMs: 0, toMs: Math.min(soundDurationMs, MAX_SOUND_MS) };
}

/** Still image: the window keeps its length and moves to start at [fromMs], inside the sound. */
export function moveWindow(p: SoundPlacement, fromMs: number, soundDurationMs: number): SoundPlacement {
  const len = p.toMs - p.fromMs;
  const from = Math.round(Math.max(0, Math.min(fromMs, soundDurationMs - len)));
  return { ...p, fromMs: from, toMs: from + len };
}

/** One waveform bar on the lane: left and width in px, height 0..1. */
export interface WaveBar {
  left: number;
  width: number;
  peak: number;
}

/** Bars of [peaks] (the whole sound) on a lane [width] px wide showing [videoDurationMs]. */
export function waveBars(
  peaks: number[],
  soundDurationMs: number,
  shiftMs: number,
  videoDurationMs: number,
  width: number
): WaveBar[] {
  if (!peaks.length || width <= 0 || videoDurationMs <= 0) return [];
  const pxPerMs = width / videoDurationMs;
  const bucketPx = (soundDurationMs / peaks.length) * pxPerMs;
  const bars: WaveBar[] = [];
  peaks.forEach((peak, i) => {
    const left = (shiftMs + (i * soundDurationMs) / peaks.length) * pxPerMs;
    if (left + bucketPx < 0 || left > width) return;
    bars.push({ left, width: Math.max(1, bucketPx * 0.6), peak: Math.max(0.08, Math.min(1, peak)) });
  });
  return bars;
}
