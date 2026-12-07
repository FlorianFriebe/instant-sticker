import { useCallback, useEffect, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import { CORNER_OWN_KEY, isFixedCorner, parseOwnCorner } from './cornerPresets';

/**
 * The "Eigene" rounding (%): loaded once, follows the ruler while it moves away from
 * Eckig/TikTok and is stored when the ruler settles.
 */
export function useCornerOwn() {
  const [own, setOwn] = useState<number>(() => parseOwnCorner(null));

  useEffect(() => {
    let alive = true;
    WaStickerBridge.getAppValue(CORNER_OWN_KEY)
      .then((raw) => {
        if (alive && raw != null) setOwn(parseOwnCorner(raw));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const follow = useCallback((percent: number) => {
    if (!isFixedCorner(percent)) setOwn(percent);
  }, []);

  const save = useCallback((percent: number) => {
    if (isFixedCorner(percent)) return;
    setOwn(percent);
    WaStickerBridge.setAppValue(CORNER_OWN_KEY, String(percent)).catch(() => undefined);
  }, []);

  return { own, follow, save };
}
