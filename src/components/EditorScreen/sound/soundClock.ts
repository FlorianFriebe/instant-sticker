/**
 * One clock for the editor's preview (#417): where the sticker's sound has to be while the picture
 * shows a moment of the video, and when the sound player must be told so. No React.
 */
import type { Playback } from '../../../types';
import { isBounce } from '../trim/playbackMath';

/** The part of a run the picture is in: "forward" goes from the range's start to its end. */
export type RunLeg = 'forward' | 'backward';

export interface RunRange {
  startMs: number;
  endMs: number;
  speed: number;
  playback: Playback;
  reverse: boolean;
}

/** Position (ms) in the finished sticker's sound while the picture shows [videoMs] on its way [leg]. */
export function soundPositionMs(videoMs: number, leg: RunLeg, range: RunRange): number {
  const length = Math.max(0, range.endMs - range.startMs);
  const speed = range.speed > 0 ? range.speed : 1;
  const fromStart = Math.min(length, Math.max(0, videoMs - range.startMs));
  const into = leg === 'forward' ? fromStart : length - fromStart;
  // "Hin und her": the second leg follows after a whole first one.
  const second = isBounce(range.playback) && (leg === 'forward') === range.reverse;
  return Math.round((into + (second ? length : 0)) / speed);
}

/** Between these checks the player runs on its own. */
const CHECK_MS = 1000;
/** The picture jumped when it is this far from where it should be by now. */
const JUMP_MS = 150;

export interface SoundFollowState {
  positionMs: number;
  atMs: number;
}

/**
 * Whether the player has to hear about [positionMs] at time [nowMs]: at the start, on a new run, after
 * a jump, and once a second against drift. [last] is what it was told before (null = it is silent).
 */
export function needsSync(last: SoundFollowState | null, positionMs: number, nowMs: number): boolean {
  if (!last) return true;
  const passed = nowMs - last.atMs;
  return passed >= CHECK_MS || Math.abs(positionMs - last.positionMs - passed) > JUMP_MS;
}
