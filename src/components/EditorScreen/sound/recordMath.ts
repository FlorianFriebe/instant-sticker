/** Rules of the microphone gesture (#345), the timer text and the recording's track. No React. */
import { Motion } from '../../../theme';
import type { LevelSample } from './useRecorder';

/** saving = the finger is done, the sound is being closed and read. */
export type RecordPhase = 'idle' | 'holding' | 'locked' | 'saving';

/** Where the held microphone is: free, over the trash (left) or over the lock (right; up works too, like in chats). */
export type RecordZone = 'hold' | 'cancel' | 'lock';

export function recordZone(dx: number, dy: number): RecordZone {
  if (dx <= -Motion.recordTargetPx) return 'cancel';
  if (dx >= Motion.recordTargetPx) return 'lock';
  return dy <= -Motion.recordUpPx && Math.abs(dy) > Math.abs(dx) ? 'lock' : 'hold';
}

/** Finger up after `heldMs`: a short tap goes on hands-free, a longer press was the recording. */
export function releaseMeans(heldMs: number): 'lock' | 'finish' {
  return heldMs < Motion.recordTapMs ? 'lock' : 'finish';
}

/** What an amplitude 0..1 looks like: speech is quiet in numbers, so it is lifted like the ear does. */
export const loudness = (amplitude: number) => Math.sqrt(Math.min(1, Math.max(0, amplitude)));

/** "2,4 s". */
export const seconds = (ms: number) => `${(Math.floor(Math.max(0, ms) / 100) / 10).toFixed(1).replace('.', ',')} s`;

/** Next to the time while recording: how long the sticker is, or how far the recording runs past it. */
export function recordRoom(elapsedMs: number, stickerMs: number): string {
  return elapsedMs > stickerMs ? `${seconds(elapsedMs - stickerMs)} länger` : `von ${seconds(stickerMs)}`;
}

/** The recording's track, always [count] bars wide. */
export interface RecordTrack {
  /** Level 0..1 per bar; null = not recorded yet. */
  bars: (number | null)[];
  /** Bars that still fit under the sticker; later ones are longer than it. */
  inSticker: number;
}

/** The track fills up in the time the sticker lasts; a longer recording is squeezed into the same width. */
export function recordTrack(samples: LevelSample[], elapsedMs: number, stickerMs: number, count: number): RecordTrack {
  const total = Math.max(1, stickerMs, elapsedMs);
  const bars: (number | null)[] = Array(count).fill(null);
  const filled = Math.min(count, Math.ceil((elapsedMs / total) * count));
  for (let i = 0; i < filled; i++) bars[i] = 0;
  for (const { ms, level } of samples) {
    const i = Math.min(count - 1, Math.floor((ms / total) * count));
    if (i < filled) bars[i] = Math.max(bars[i] ?? 0, level);
  }
  return { bars, inSticker: Math.round((Math.min(stickerMs, total) / total) * count) };
}
