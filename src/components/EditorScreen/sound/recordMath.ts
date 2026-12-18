/** Thresholds of the WhatsApp-like mic gesture (#345) and the timer text. No React. */
import { Motion } from '../../../theme';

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
