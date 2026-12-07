/** Moving text on the canvas: what a text looks like at each moment of its animation loop. */
import type { TextAnim } from '../../types';

/** One loop of a moving text, as the sticker plays it (20 frames × 100 ms, see TextAnimation.kt). */
export const TEXT_ANIM_LOOP_MS = 2000;

const FADE_PART = 0.4;
const WORDS_PART = 0.7;
const WIGGLE_DEG = 8;
const PULSE_GROW = 0.12;
const BEATS = 2;

/** Look of a text at one moment of the loop: opacity, extra rotation, scale, share of words shown. */
export interface TextAnimEffect {
  alpha: number;
  rotation: number;
  scale: number;
  words: number;
}

/**
 * Mirror of TextAnimation.effect in Kotlin, so the editor preview moves like the
 * exported sticker. `progress` runs from 0 to 1 over one loop.
 */
export function textAnimEffect(anim: TextAnim | undefined, progress: number): TextAnimEffect {
  'worklet';
  const t = Math.min(1, Math.max(0, progress));
  const wave = 2 * Math.PI * BEATS * t;
  const still = { alpha: 1, rotation: 0, scale: 1, words: 1 };
  switch (anim) {
    case 'fade':
      return { ...still, alpha: Math.min(1, t / FADE_PART) };
    case 'wiggle':
      return { ...still, rotation: Math.sin(wave) * WIGGLE_DEG };
    case 'pulse':
      return { ...still, scale: 1 + PULSE_GROW * (0.5 - 0.5 * Math.cos(wave)) };
    case 'words':
      return { ...still, words: Math.min(1, t / WORDS_PART) };
    default:
      return still;
  }
}

/** True when a text moves in the sticker. */
export function isTextAnimated(anim: TextAnim | undefined): boolean {
  return anim === 'fade' || anim === 'wiggle' || anim === 'pulse' || anim === 'words';
}
