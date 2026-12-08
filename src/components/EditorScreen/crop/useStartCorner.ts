/** Puts the rounding chosen under "Neue Sticker starten mit" on a newly opened sticker. */
import { useEffect } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import { CORNER_OWN_KEY, parseOwnCorner } from './cornerPresets';
import { startCornerRatio, useCornerStart } from './cornerStart';

export function useStartCorner(textOnly: boolean, setRatio: (ratio: number) => void) {
  const [choice] = useCornerStart();
  useEffect(() => {
    // Text-only stickers have no image to round; TikTok is what the editor opens with anyway.
    if (textOnly || choice === 'tiktok') return;
    if (choice === 'square') {
      setRatio(startCornerRatio('square', 0));
      return;
    }
    let alive = true;
    WaStickerBridge.getAppValue(CORNER_OWN_KEY)
      .then((raw) => {
        if (alive) setRatio(startCornerRatio('own', parseOwnCorner(raw)));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [choice, textOnly, setRatio]);
}
