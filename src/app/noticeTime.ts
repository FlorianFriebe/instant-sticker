/**
 * How long notices stay on screen: two times for the whole app. "short" is a confirmation nobody has to act on,
 * "long" is an error, an instruction or anything with a button ("Rückgängig"). Android's setting "Zeit zum
 * Reagieren" makes both longer.
 */
import { useEffect, useRef } from 'react';
import { AccessibilityInfo } from 'react-native';
import { Motion } from '../theme';

export type NoticeKind = 'short' | 'long';

const base: Record<NoticeKind, number> = { short: Motion.noticeMs, long: Motion.noticeLongMs };
const current: Record<NoticeKind, number> = { ...base };

export function noticeMs(kind: NoticeKind): number {
  return current[kind];
}

/** Asks Android for its times (app start and each return to the app); keeps the last ones when that fails. */
export async function loadNoticeTimes(): Promise<void> {
  try {
    const [short, long] = await Promise.all([
      AccessibilityInfo.getRecommendedTimeoutMillis(base.short),
      AccessibilityInfo.getRecommendedTimeoutMillis(base.long),
    ]);
    // Never shorter than our own time, whatever the system answers.
    current.short = Math.max(base.short, short);
    current.long = Math.max(base.long, long);
  } catch {
    // Keep what we have.
  }
}

/** Calls `clear` once `shown` (message, state …) has been up for its time; a new value starts over, a falsy one stops. */
export function useNoticeTimeout(shown: unknown, clear: () => void, kind: NoticeKind): void {
  const latest = useRef(clear);
  useEffect(() => {
    latest.current = clear;
  });
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => latest.current(), noticeMs(kind));
    return () => clearTimeout(timer);
  }, [shown, kind]);
}
