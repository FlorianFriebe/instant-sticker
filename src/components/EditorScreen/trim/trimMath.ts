/** Pure helpers for the "Trimmen" filmstrip (no React). */

/** One frame at 30 fps, the step of "Bild für Bild". */
export const FRAME_MS = 1000 / 30;
/** Shortest and longest clip WhatsApp accepts (ms). */
export const MIN_CLIP_MS = 400;
export const MAX_CLIP_MS = 10_000;
/** Width (dp) of one frame on the zoomed strip: wide enough for its frame number (about 8 frames visible). */
export const FINE_FRAME_DP = 36;

export type Edge = 'start' | 'end';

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

/** How much the strip is magnified so that frames sit FINE_FRAME_DP apart (1–60×). */
export function fineZoom(durationMs: number, stripWidth: number): number {
  if (durationMs <= 0 || stripWidth <= 0) return 1;
  const framePx = (FRAME_MS / durationMs) * stripWidth;
  return clamp(FINE_FRAME_DP / framePx, 1, 60);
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

/**
 * Left edge of the "Anfang | Ende" buttons centred on the playhead at `x`,
 * kept inside a strip of `width` (both buttons together are `boxWidth` wide).
 */
export function cutBoxLeft(x: number, boxWidth: number, width: number): number {
  return clamp(x - boxWidth / 2, 0, Math.max(0, width - boxWidth));
}
