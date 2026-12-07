/** "Dein Name": the creator name WhatsApp shows under every pack, saved on the phone. */
import { useCallback, useEffect, useState } from 'react';
import { WaStickerBridge } from '../../native/waSticker';
import { normalizePublisher, PUBLISHER_KEY } from './settingsLogic';

/** Reloads when the settings open; [save] stores the cleaned-up name (empty = back to "Instant Sticker"). */
export function usePublisherName(visible: boolean) {
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    WaStickerBridge.getAppValue(PUBLISHER_KEY)
      .then((raw) => active && setName(normalizePublisher(raw)))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [visible]);

  const save = useCallback((raw: string) => {
    const next = normalizePublisher(raw);
    setName(next);
    WaStickerBridge.setAppValue(PUBLISHER_KEY, next).catch(() => {});
  }, []);

  return { name, save };
}
