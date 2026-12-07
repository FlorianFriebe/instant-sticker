/** Saved switch "Start und Ende erkennen" (on by default) for the trim tab and Einstellungen. */
import { useEffect, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';

/** Saved app value: "0" = "Start und Ende erkennen" off; anything else (or nothing) = on. */
const AUTO_LOOP_KEY = 'autoTrimLoop';

export async function loadAutoLoopEnabled(): Promise<boolean> {
  try {
    return (await WaStickerBridge.getAppValue(AUTO_LOOP_KEY)) !== '0';
  } catch {
    return true;
  }
}

/** "Start und Ende erkennen" switch for Einstellungen (on by default). */
export function useAutoLoopSetting(): [boolean, (next: boolean) => void] {
  const [on, setOn] = useState(true);
  useEffect(() => {
    let active = true;
    void loadAutoLoopEnabled().then((v) => {
      if (active) setOn(v);
    });
    return () => {
      active = false;
    };
  }, []);
  const change = (next: boolean) => {
    setOn(next);
    WaStickerBridge.setAppValue(AUTO_LOOP_KEY, next ? '1' : '0').catch(() => {});
  };
  return [on, change];
}
