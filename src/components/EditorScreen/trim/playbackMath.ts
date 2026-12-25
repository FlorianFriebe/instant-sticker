/**
 * "Vorwärts | Rückwärts | Hin & her" and "Endlos" as the timeline shows them, and the saved values
 * behind them (`playback` and `reverse`). No React.
 */
import type { Playback } from '../../../types';

export type Direction = 'forward' | 'backward' | 'bounce';

export interface Run {
  playback: Playback;
  reverse: boolean;
}

export const DIRECTION_OPTIONS: { value: Direction; label: string }[] = [
  { value: 'forward', label: 'Vorwärts' },
  { value: 'backward', label: 'Rückwärts' },
  { value: 'bounce', label: 'Hin & her' },
];

export const isBounce = (playback: Playback) => playback === 'bounce' || playback === 'bounceOnce';
export const playsOnce = (playback: Playback) => playback === 'once' || playback === 'bounceOnce';

const playbackOf = (bounce: boolean, once: boolean): Playback =>
  bounce ? (once ? 'bounceOnce' : 'bounce') : once ? 'once' : 'loop';

/** Older stickers may run back and forth starting backwards; in a loop that looks the same. */
export function directionOf({ playback, reverse }: Run): Direction {
  if (isBounce(playback)) return 'bounce';
  return reverse ? 'backward' : 'forward';
}

export function withDirection(run: Run, direction: Direction): Run {
  return { playback: playbackOf(direction === 'bounce', playsOnce(run.playback)), reverse: direction === 'backward' };
}

/** "Endlos" on or off; the direction stays. */
export function toggleEndless(run: Run): Run {
  return { ...run, playback: playbackOf(isBounce(run.playback), !playsOnce(run.playback)) };
}
