import { useEffect, useState } from 'react';
import { WaStickerBridge } from '../../native/waSticker';
import {
  DEFAULT_FANG_RULES,
  FANG_RULES_KEY,
  FANG_SEEN_KEY,
  parseFangRules,
  parseSeenApps,
  type FangRules,
} from './fangRules';

/** Sticker-Fang rules and the apps seen in screenshots, reloaded whenever settings open. */
export function useFangRules(visible: boolean) {
  const [rules, setRules] = useState<FangRules>(DEFAULT_FANG_RULES);
  const [seen, setSeen] = useState<string[]>([]);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    Promise.all([WaStickerBridge.getAppValue(FANG_RULES_KEY), WaStickerBridge.getAppValue(FANG_SEEN_KEY)])
      .then(([r, s]) => {
        if (!active) return;
        setRules(parseFangRules(r));
        setSeen(parseSeenApps(s));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [visible]);

  const update = (patch: Partial<FangRules>) => {
    const next = { ...rules, ...patch };
    setRules(next);
    WaStickerBridge.setAppValue(FANG_RULES_KEY, JSON.stringify(next)).catch(() => {});
  };

  return { rules, seen, update };
}
