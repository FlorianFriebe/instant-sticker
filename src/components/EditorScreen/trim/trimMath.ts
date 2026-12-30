/** Pure helpers for the "Trimmen" filmstrip (no React). */

/** One frame at 30 fps, the step of "Bild für Bild". */
export const FRAME_MS = 1000 / 30;
/** Shortest and longest clip WhatsApp accepts (ms). */
export const MIN_CLIP_MS = 400;
export const MAX_CLIP_MS = 10_000;
/** A finger resting this long on a handle or the white line goes on frame by frame. */
export const LONG_PRESS_MS = 350;

export type Edge = 'start' | 'end';
/** A handle of "Feinschnitt": the clip's own, or one of the sound while the chain is open. */
export type FineHandle = Edge | 'soundStart' | 'soundEnd';

export const isSoundHandle = (h: FineHandle) => h === 'soundStart' || h === 'soundEnd';
export const edgeOf = (h: FineHandle): Edge => (h === 'start' || h === 'soundStart' ? 'start' : 'end');
export const handleOf = (edge: Edge, sound: boolean): FineHandle =>
  sound ? (edge === 'start' ? 'soundStart' : 'soundEnd') : edge;
/** Name of a handle on the canvas while it is set. */
export const HANDLE_NAMES: Record<FineHandle, string> = {
  start: 'Anfang', end: 'Ende', soundStart: 'Ton-Anfang', soundEnd: 'Ton-Ende',
};
/** In "Feinschnitt" a handle follows the finger this much slower, so single frames can be hit. */
export const FINE_DRAG = 0.15;
/** Share of a short clip each handle may claim; the rest stays free for the white line. */
const HANDLE_SHARE = 0.35;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** New [start, end] after moving `edge` to `ms`, keeping the clip 0.4–10 s inside the media. */
export function moveEdge(
  edge: Edge,
  ms: number,
  startMs: number,
  endMs: number,
  durationMs: number
): [number, number] {
  const dur = Math.max(MIN_CLIP_MS, durationMs);
  if (edge === 'start') {
    const lo = Math.max(0, endMs - MAX_CLIP_MS);
    const hi = Math.max(0, endMs - MIN_CLIP_MS);
    return [clamp(ms, lo, hi), endMs];
  }
  const lo = Math.min(dur, startMs + MIN_CLIP_MS);
  const hi = Math.min(dur, startMs + MAX_CLIP_MS);
  return [startMs, clamp(ms, lo, hi)];
}

/** `ms` rounded to the nearest whole frame. */
export function snapToFrame(ms: number): number {
  return Math.round(ms / FRAME_MS) * FRAME_MS;
}

/** 1-based frame number shown in "Bild für Bild". */
export function frameNumber(ms: number): number {
  return Math.round(ms / FRAME_MS) + 1;
}

/**
 * Which handle a touch at `x` grabs. Each handle (drawn centred on `startX` /
 * `endX`) reaches `inner` px towards the middle of the clip but only `outer` px
 * towards the screen edge, so a finger near the edge is not needed to grab it.
 * Overlapping reaches go to the nearer handle; null = the playhead.
 */
export function pickEdge(
  x: number,
  startX: number,
  endX: number,
  handle: number,
  inner: number,
  outer: number
): Edge | null {
  const half = handle / 2;
  const onStart = x >= startX - half - outer && x <= startX + half + inner;
  const onEnd = x >= endX - half - inner && x <= endX + half + outer;
  if (onStart && onEnd) return Math.abs(x - startX) <= Math.abs(x - endX) ? 'start' : 'end';
  return onStart ? 'start' : onEnd ? 'end' : null;
}

/** Handle time pulled onto the parked playhead when it comes within `snapMs`. */
export function snapToPlayhead(ms: number, parkedMs: number | null, snapMs: number): number {
  return parkedMs !== null && Math.abs(ms - parkedMs) <= snapMs ? parkedMs : ms;
}

/**
 * "Anfang hier" / "Ende hier": puts one edge on the playhead. When the other
 * edge would end up on the wrong side, it moves along and keeps the clip length.
 */
export function edgeAtPlayhead(
  edge: Edge,
  playheadMs: number,
  startMs: number,
  endMs: number,
  durationMs: number
): [number, number] {
  const dur = Math.max(MIN_CLIP_MS, durationMs);
  const length = Math.max(MIN_CLIP_MS, endMs - startMs);
  if (edge === 'start') {
    const s = clamp(playheadMs, 0, dur - MIN_CLIP_MS);
    let e = endMs < s + MIN_CLIP_MS ? Math.min(dur, s + length) : endMs;
    e = Math.min(e, s + MAX_CLIP_MS);
    return [s, Math.max(e, s + MIN_CLIP_MS)];
  }
  const e = clamp(playheadMs, MIN_CLIP_MS, dur);
  let s = startMs > e - MIN_CLIP_MS ? Math.max(0, e - length) : startMs;
  s = Math.max(s, e - MAX_CLIP_MS);
  return [Math.min(s, e - MIN_CLIP_MS), e];
}

/**
 * Frame the editor cuts out to preview "Freistellen" on a video or GIF: the middle of
 * the trimmed clip, rounded to whole frames so small handle moves give the same frame.
 */
export function cutoutPreviewMs(startMs: number, endMs: number): number {
  const mid = (Math.max(0, startMs) + Math.max(startMs, endMs)) / 2;
  return Math.round(Math.round(mid / FRAME_MS) * FRAME_MS);
}

/** Seconds with one decimal and a comma, without unit: 3200 → "3,2". */
function sec(ms: number): string {
  return (Math.max(0, ms) / 1000).toFixed(1).replace('.', ',');
}

/** Row under the trim strip: 400, 3200 → "0,4 – 3,2 s · 2,8 s". */
export function rangeLabel(startMs: number, endMs: number): string {
  return `${sec(startMs)} – ${sec(endMs)} s · ${sec(endMs - startMs)} s`;
}

/** Room inside a clip `clipPx` wide that belongs to a handle, at most `inner` beside the handle itself. */
export function innerReach(clipPx: number, handle: number, inner: number): number {
  return Math.min(inner, Math.max(-handle / 2, clipPx * HANDLE_SHARE - handle / 2));
}

/** The whole recording; of one longer than a sticker the 10 s from the current start on. */
export function wholeRange(startMs: number, durationMs: number): [number, number] {
  const start = clamp(startMs, 0, Math.max(0, durationMs - MAX_CLIP_MS));
  return [start, Math.min(durationMs, start + MAX_CLIP_MS)];
}

/** Whether the handles already take in as much as they can. */
export function isWhole(startMs: number, endMs: number, durationMs: number): boolean {
  return endMs - startMs >= Math.min(durationMs, MAX_CLIP_MS) - FRAME_MS / 2;
}

/** The moment the picture shows while something is set on the timeline: "Ende 3,00 s · Bild 91"; null while it plays. */
export function trimTimeLabel(s: {
  trimFine: FineHandle | null;
  scrubMs: number | null;
  parkedMs: number | null;
  trimStartMs: number;
  trimEndMs: number;
}): string | null {
  const ms = s.scrubMs ?? s.parkedMs;
  if (ms === null) return null;
  const edge = s.scrubMs === s.trimStartMs ? 'start' : s.scrubMs === s.trimEndMs ? 'end' : null;
  const handle = s.trimFine ?? edge;
  return `${handle ? `${HANDLE_NAMES[handle]} ` : ''}${(ms / 1000).toFixed(2).replace('.', ',')} s · Bild ${frameNumber(ms)}`;
}
