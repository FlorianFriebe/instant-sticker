/** The three ratio buttons of "Zuschnitt → Verhältnis" with their own values, kept on the phone (#299). */
import { useCallback, useEffect, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import type { AspectLock } from '../../../types';
import { RATIO_PILLS } from '../editorOptions';
import { parsePills } from './ratioMath';

const KEY = 'cropRatioPills';

export function useRatioPills() {
  const [pills, setPills] = useState<AspectLock[]>(RATIO_PILLS);

  useEffect(() => {
    let alive = true;
    WaStickerBridge.getAppValue(KEY)
      .then((raw) => {
        if (alive && raw != null) setPills(parsePills(raw));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  /** Gives button `index` the value `next` (upright) and stores all four. */
  const setPill = useCallback((index: number, next: AspectLock) => {
    setPills((current) => {
      const list = current.map((v, i) => (i === index ? next : v));
      WaStickerBridge.setAppValue(KEY, JSON.stringify(list)).catch(() => undefined);
      return list;
    });
  }, []);

  return { pills, setPill };
}
