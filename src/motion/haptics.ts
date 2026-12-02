import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/**
 * Semantic haptic feedback. Screens call `haptic('select')` etc. instead of
 * picking vibration patterns themselves, so the whole app feels the same.
 *
 * - `select`    switching a tab, segment or chip
 * - `tick`      passing a detent (slider ends, sheet snap points)
 * - `threshold` a drag crossed the point where it will commit
 * - `dragStart` a drag picked something up
 * - `toggleOn` / `toggleOff` a switch-like control changed state
 * - `success`   a long task finished (sticker saved)
 */
export type HapticKind = 'select' | 'tick' | 'threshold' | 'dragStart' | 'toggleOn' | 'toggleOff' | 'success';

// Android system haptics: crisp, no VIBRATE permission needed, respect the
// user's "touch feedback" setting.
const ANDROID: Record<HapticKind, Haptics.AndroidHaptics> = {
  select: Haptics.AndroidHaptics.Segment_Tick,
  tick: Haptics.AndroidHaptics.Segment_Frequent_Tick,
  threshold: Haptics.AndroidHaptics.Gesture_End,
  dragStart: Haptics.AndroidHaptics.Drag_Start,
  toggleOn: Haptics.AndroidHaptics.Toggle_On,
  toggleOff: Haptics.AndroidHaptics.Toggle_Off,
  success: Haptics.AndroidHaptics.Confirm,
};

let enabled = true;

/** Mirrors the "Vibration" setting; loaded at app start, changed in Einstellungen. */
export function setHapticsEnabled(next: boolean): void {
  enabled = next;
}

export function isHapticsEnabled(): boolean {
  return enabled;
}

/** Fire-and-forget; never throws (no-op on unsupported devices). */
export function haptic(kind: HapticKind): void {
  if (!enabled) return;
  const run =
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(ANDROID[kind])
      : kind === 'success'
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : kind === 'select' || kind === 'tick'
      ? Haptics.selectionAsync()
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  run.catch(() => {});
}
