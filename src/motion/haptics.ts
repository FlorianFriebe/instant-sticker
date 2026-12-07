/** haptic(): semantic vibration (tick, snap, success …) that respects the "Vibration" setting. */
import { WaStickerBridge } from '../native/waSticker';

/**
 * Semantic haptic feedback, subtle on purpose. Screens call `haptic('tick')`
 * etc. instead of picking vibration patterns, so the whole app feels the same.
 * Only "physical" moments vibrate; a plain tap on a tab, chip or segment does
 * not (the animation already answers it).
 *
 * - `tick`      passing one step of a ruler, landing on a new page (very light)
 * - `snap`      landing firmly on a named stop or snap point (ruler stop, sheet open/closed)
 * - `threshold` a drag crossed the point where it will commit
 * - `dragStart` a long press picked something up
 * - `toggleOn` / `toggleOff` a switch changed state (off is lighter)
 * - `add`       a sticker was added to a pack (click + light echo)
 * - `success`   a long task finished (sticker saved)
 *
 * Played natively on the vibration motor (StickerHaptics.kt, HapticSpecs.kt),
 * independent of Android's touch vibration setting; only this switch counts.
 */
export type HapticKind = 'tick' | 'snap' | 'threshold' | 'dragStart' | 'toggleOn' | 'toggleOff' | 'add' | 'success';

let enabled = true;

/** Mirrors the "Vibration" setting; loaded at app start, changed in Einstellungen. */
export function setHapticsEnabled(next: boolean): void {
  enabled = next;
}

export function isHapticsEnabled(): boolean {
  return enabled;
}

/** Fire-and-forget; never throws (no-op outside Android). */
export function haptic(kind: HapticKind): void {
  if (!enabled) return;
  try {
    WaStickerBridge.haptic(kind);
  } catch {
    // Haptics are a nicety; never let them break an action.
  }
}

/** Haptic for a switch that just changed to `on`. */
export function toggleHaptic(on: boolean): void {
  haptic(on ? 'toggleOn' : 'toggleOff');
}
