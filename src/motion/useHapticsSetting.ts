import { useCallback, useEffect, useState } from 'react';
import { WaStickerBridge } from '../native/waSticker';
import { haptic, isHapticsEnabled, setHapticsEnabled } from './haptics';

/** Load the saved "Vibration" setting into the haptics module (call once at app start). */
export function loadHapticsSetting(): void {
  WaStickerBridge.isHapticsEnabled()
    .then(setHapticsEnabled)
    .catch(() => {});
}

/** "Vibration" switch state for Einstellungen; persists natively. */
export function useHapticsSetting(): [boolean, (next: boolean) => void] {
  const [on, setOn] = useState(isHapticsEnabled);
  useEffect(() => {
    WaStickerBridge.isHapticsEnabled()
      .then((saved) => {
        setHapticsEnabled(saved);
        setOn(saved);
      })
      .catch(() => {});
  }, []);
  const change = useCallback((next: boolean) => {
    setHapticsEnabled(next);
    setOn(next);
    // Let the user feel what they just switched on (a quick test, too).
    if (next) haptic('toggleOn');
    WaStickerBridge.setHapticsEnabled(next).catch(() => {});
  }, []);
  return [on, change];
}
