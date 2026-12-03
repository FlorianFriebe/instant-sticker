import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/**
 * Semantic haptic feedback. Screens call `haptic('select')` etc. instead of
 * picking vibration patterns themselves, so the whole app feels the same.
 *
 * - `select`    switching a tab, segment or chip
 * - `tick`      passing one step of a ruler (very light)
 * - `snap`      landing firmly on a named stop or snap point (ruler stop, sheet open/closed)
 * - `threshold` a drag crossed the point where it will commit
 * - `dragStart` a drag picked something up
 * - `toggleOn` / `toggleOff` a switch-like control changed state
 * - `add`       a sticker was added to a pack (firm click + light echo)
 * - `success`   a long task finished (sticker saved)
 */
export type HapticKind =
  | 'select'
  | 'tick'
  | 'snap'
  | 'threshold'
  | 'dragStart'
  | 'toggleOn'
  | 'toggleOff'
  | 'add'
  | 'success';

// Android system haptics: crisp, no VIBRATE permission needed, respect the
// user's "touch feedback" setting.
const ANDROID: Record<HapticKind, Haptics.AndroidHaptics> = {
  select: Haptics.AndroidHaptics.Segment_Tick,
  tick: Haptics.AndroidHaptics.Segment_Frequent_Tick,
  // VIRTUAL_KEY maps to the crisp, firm "click" effect.
  snap: Haptics.AndroidHaptics.Virtual_Key,
  threshold: Haptics.AndroidHaptics.Gesture_End,
  dragStart: Haptics.AndroidHaptics.Drag_Start,
  toggleOn: Haptics.AndroidHaptics.Toggle_On,
  toggleOff: Haptics.AndroidHaptics.Toggle_Off,
  add: Haptics.AndroidHaptics.Virtual_Key,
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
      : kind === 'snap' || kind === 'add'
      ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  run.catch(() => {});
  // "add" ends with a light echo so it reads as "dropped in".
  if (kind === 'add') setTimeout(() => enabled && haptic('tick'), ADD_ECHO_MS);
}

/** Delay of the light echo after the click of `add`. */
const ADD_ECHO_MS = 70;
