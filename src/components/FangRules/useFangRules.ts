import { useEffect, useState } from 'react';
import { WaStickerBridge } from '../../native/waSticker';
import { showError } from '../ui/appDialog';
import {
  DEFAULT_FANG_RULES,
  FANG_RULES_KEY,
  FANG_SEEN_KEY,
  parseFangRules,
  mergeApps,
  parseSeenApps,
  type FangRules,
} from './fangRules';

/** Sticker-Magnet rules and the apps seen in screenshots, reloaded whenever settings open. */
export function useFangRules(visible: boolean) {
  const [rules, setRules] = useState<FangRules>(DEFAULT_FANG_RULES);
  const [seen, setSeen] = useState<string[]>([]);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    Promise.all([
      WaStickerBridge.getAppValue(FANG_RULES_KEY),
      WaStickerBridge.getAppValue(FANG_SEEN_KEY),
      // Apps of screenshots already on the phone, so there is something to choose before the first catch.
      WaStickerBridge.getScreenshotApps().catch(() => [] as string[]),
    ])
      .then(([r, s, gallery]) => {
        if (!active) return;
        setRules(parseFangRules(r));
        setSeen(mergeApps(parseSeenApps(s), gallery));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [visible]);

  const update = (patch: Partial<FangRules>) => {
    const next = { ...rules, ...patch };
    setRules(next);
    // Back to what is really saved, so the switch never shows something that is not set.
    WaStickerBridge.setAppValue(FANG_RULES_KEY, JSON.stringify(next)).catch((e: unknown) => {
      setRules((now) => (now === next ? rules : now));
      showError('Einstellung nicht gespeichert', e);
    });
  };

  return { rules, seen, update };
}
