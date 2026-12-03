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
