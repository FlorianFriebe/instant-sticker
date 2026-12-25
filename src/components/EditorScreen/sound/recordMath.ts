/** Thresholds of the WhatsApp-like mic gesture (#345) and the timer text. No React. */
import { Motion } from '../../../theme';
import type { LevelSample } from './useRecorder';

export type RecordPhase = 'idle' | 'holding' | 'locked';

/** What a finger offset while holding means: keep holding, throw away (left) or lock (up). */
export function recordGesture(dx: number, dy: number): 'hold' | 'cancel' | 'lock' {
  if (dx <= -Motion.recordCancelPx && Math.abs(dx) > Math.abs(dy)) return 'cancel';
  if (dy <= -Motion.recordLockPx && Math.abs(dy) >= Math.abs(dx)) return 'lock';
  return 'hold';
}

/** "0:04,2" for the recording bar and the mini-player. */
export function recordTime(ms: number): string {
  const tenths = Math.max(0, Math.floor(ms / 100));
  const s = Math.floor(tenths / 10);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')},${tenths % 10}`;
}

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
