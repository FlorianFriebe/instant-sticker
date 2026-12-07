import { useCallback, useEffect, useRef, useState } from 'react';
import { WaStickerBridge } from '../native/waSticker';
import { WHATS_NEW } from './notes';
import { SEEN_KEY, latestId, parseSeenId, unseenItems } from './whatsNewLogic';

interface WhatsNew {
  /** Installed version name for the title, if known. */
  versionName: string | null;
  items: string[];
}

function markSeen() {
  WaStickerBridge.setAppValue(SEEN_KEY, String(latestId(WHATS_NEW))).catch(() => {});
}

/**
 * Shows the "Neu in dieser Version" note once after an update.
 * Waits until the intro decision is known ([showOnboarding] not null); a fresh install only
 * remembers the current notes, so the note first appears after the next update.
 */
export function useWhatsNew(showOnboarding: boolean | null) {
  const [note, setNote] = useState<WhatsNew | null>(null);
  const checked = useRef(false);

  useEffect(() => {
    if (showOnboarding === null || checked.current) return;
    checked.current = true;
    if (showOnboarding) {
      markSeen();
      return;
    }
    let alive = true;
    (async () => {
      try {
        const [raw, version] = await Promise.all([
          WaStickerBridge.getAppValue(SEEN_KEY),
          WaStickerBridge.getAppVersion().catch(() => null),
        ]);
        const items = unseenItems(WHATS_NEW, parseSeenId(raw), false);
        if (items.length === 0) return;
        if (alive) setNote({ versionName: version?.name ?? null, items });
      } catch {
        // Off Android or the saved value cannot be read: no note.
      }
    })();
    return () => {
      alive = false;
    };
  }, [showOnboarding]);

  /** "Neuigkeiten" in the settings: the newest bullets again, seen or not. */
  const showRecent = useCallback(() => {
    WaStickerBridge.getAppVersion()
      .catch(() => null)
      .then((version) => setNote({ versionName: version?.name ?? null, items: unseenItems(WHATS_NEW, 0, false) }));
  }, []);

  const close = useCallback(() => {
    markSeen();
    setNote(null);
  }, []);

  return { note, close, showRecent };
}
