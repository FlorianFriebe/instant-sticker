/**
 * How smooth an animated sticker will play (pure, no React).
 *
 * WhatsApp allows 500 KB per animated sticker; about 60 frames fit at good
 * quality (WebpStickerEngine / StickerGeometry.animPresets in Kotlin). The longer
 * the sticker plays, the fewer frames per second remain.
 */
import type { Playback } from '../../../types';
import { isBounce } from './playbackMath';

/** Frames that fit into 500 KB at good quality (estimate). */
export const FRAME_BUDGET = 60;
/** From this many frames per second on it looks fluid. */
export const SMOOTH_FPS = 20;
/** Below this it looks choppy; in between "geht so". */
export const OK_FPS = 12;

export type Smoothness = 'smooth' | 'ok' | 'choppy';

/** "Hin und her" plays every frame twice (forward and back), so it needs twice the frames. */
const playbackFactor = (playback: Playback) => (isBounce(playback) ? 2 : 1);

/** Estimated frames per second of the finished sticker for a clip of [clipMs] source time. */
export function estimatedFps(clipMs: number, speed: number, playback: Playback): number {
  if (clipMs <= 0 || speed <= 0) return SMOOTH_FPS;
  const playedS = (clipMs / speed / 1000) * playbackFactor(playback);
  return FRAME_BUDGET / playedS;
}

export function smoothnessOf(clipMs: number, speed: number, playback: Playback): Smoothness {
  const fps = estimatedFps(clipMs, speed, playback);
  if (fps >= SMOOTH_FPS) return 'smooth';
  if (fps >= OK_FPS) return 'ok';
  return 'choppy';
}

/** Longest clip (source ms) that still reaches [fps]. */
function clipMsForFps(fps: number, speed: number, playback: Playback): number {
  return ((FRAME_BUDGET / fps) * 1000 * speed) / playbackFactor(playback);
}

/** Seconds the finished sticker runs, in ms. */
export const playedMs = (clipMs: number, speed: number, playback: Playback) =>
  (Math.max(0, clipMs) / (speed > 0 ? speed : 1)) * playbackFactor(playback);

/** Clip lengths (source ms) up to which the sticker stays smooth and "geht so". */
export function smoothLimitsMs(speed: number, playback: Playback): { smoothMs: number; okMs: number } {
  return { smoothMs: clipMsForFps(SMOOTH_FPS, speed, playback), okMs: clipMsForFps(OK_FPS, speed, playback) };
}

/** How much of the scale is green and yellow; the rest is red. */
export const SMOOTH_SHARE = 0.47;
export const OK_SHARE = 0.31;

/** Where a clip stands on the scale (0..1): green up to 3 s of sticker, yellow up to 5 s, then red. */
export function scalePosition(clipMs: number, speed: number, playback: Playback): number {
  const { smoothMs, okMs } = smoothLimitsMs(speed, playback);
  if (clipMs <= smoothMs) return Math.max(0, clipMs / smoothMs) * SMOOTH_SHARE;
  if (clipMs <= okMs) return SMOOTH_SHARE + ((clipMs - smoothMs) / (okMs - smoothMs)) * OK_SHARE;
  // The scale ends at twice the yellow limit: 10 s at normal speed, the longest sticker.
  return Math.min(1, SMOOTH_SHARE + OK_SHARE + ((clipMs - okMs) / okMs) * (1 - SMOOTH_SHARE - OK_SHARE));
}
