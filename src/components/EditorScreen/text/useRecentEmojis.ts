/** The emojis used last (app value shared with the emoji grid), for the small Sticker card on the tablet. */
import { useCallback, useEffect, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import { RECENT_EMOJIS_KEY, rememberEmoji } from './emojiSearch';

/** Reads the list again whenever `refresh` changes (e.g. the open card). */
export function useRecentEmojis(refresh: unknown) {
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    WaStickerBridge.getAppValue(RECENT_EMOJIS_KEY)
      .then((raw) => {
        const list = raw ? (JSON.parse(raw) as unknown) : [];
        if (alive && Array.isArray(list)) setRecent(list.filter((e): e is string => typeof e === 'string'));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [refresh]);
  const remember = useCallback((emoji: string) => {
    setRecent((prev) => {
      const next = rememberEmoji(prev, emoji);
      WaStickerBridge.setAppValue(RECENT_EMOJIS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);
  return { recent, remember };
}
