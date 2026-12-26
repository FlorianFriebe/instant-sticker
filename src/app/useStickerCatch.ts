import { useCallback, useState } from 'react';
import { logHandledError } from '../native/crashLog';
import { WaStickerBridge } from '../native/waSticker';
import type { LoadedMedia, OverlaySettings } from '../types';
import { showError, showInfo } from '../components/ui/appDialog';
import { useInboxClear } from './useInboxClear';

/** "Sticker-Magnet": captured inbox, watcher on/off, its settings and the quick tile. */
export function useStickerCatch() {
  const [capturedInbox, setCapturedInbox] = useState<LoadedMedia[]>([]);
  const [watcherRunning, setWatcherRunning] = useState(false);
  /** The Sticker-Magnet tile already sits in the quick settings: the settings row says so instead of offering it. */
  const [quickTileAdded, setQuickTileAdded] = useState(false);
  const [overlaySettings, setOverlaySettings] = useState<OverlaySettings>({
    autoOpenEnabled: false,
  });

  const refreshInboxAndSettings = useCallback(async () => {
    try {
      const [inbox, settings, running] = await Promise.all([
        WaStickerBridge.getCapturedInbox(),
        WaStickerBridge.getOverlaySettings(),
        WaStickerBridge.isWatcherRunning(),
      ]);
      setCapturedInbox(inbox);
      setOverlaySettings(settings);
      setWatcherRunning(running);
      setQuickTileAdded(await WaStickerBridge.isQuickTileAdded());
    } catch (e) {
      // ignore outside Android runtime
      logHandledError('Inbox und Einstellungen laden', e);
    }
  }, []);

  const toggleWatcher = async () => {
    try {
      const next = !watcherRunning;
      const actual = await WaStickerBridge.setWatcherRunning(next);
      setWatcherRunning(actual);
    } catch (err: unknown) {
      showError('Sticker-Magnet', err);
    }
  };

  const addQuickTile = async () => {
    try {
      const status = await WaStickerBridge.requestAddQuickTile();
      // The row turns into "In der Schnellstartleiste ✓": no extra message needed.
      if (status === 'added' || status === 'already_added') setQuickTileAdded(true);
      else if (status === 'manual') {
        showInfo(
          'Kachel hinzufügen',
          'Zieh die Schnellstartleiste herunter, tippe auf den Stift und zieh „Sticker-Magnet“ hinein.'
        );
      }
    } catch (err: unknown) {
      showError('Kachel-Fehler', err);
    }
  };

  /** The switch goes back when saving fails, so it never shows something that is not set. */
  const changeSettings = async (next: OverlaySettings) => {
    const before = overlaySettings;
    setOverlaySettings(next);
    try {
      await WaStickerBridge.updateOverlaySettings(next);
    } catch (e) {
      setOverlaySettings(before);
      showError('Einstellung nicht gespeichert', e);
    }
  };

  /** True when the capture is gone. */
  const removeInboxItem = async (uri: string): Promise<boolean> => {
    try {
      await WaStickerBridge.removeCapturedItem(uri);
    } catch (e) {
      showError('Aufnahme nicht entfernt', e);
      return false;
    }
    await refreshInboxAndSettings();
    return true;
  };

  const inboxClear = useInboxClear(refreshInboxAndSettings);
  const shownInbox = inboxClear.visible(capturedInbox);

  return {
    capturedInbox: shownInbox,
    watcherRunning,
    setWatcherRunning,
    quickTileAdded,
    overlaySettings,
    refreshInboxAndSettings,
    toggleWatcher,
    addQuickTile,
    changeSettings,
    removeInboxItem,
    clearInbox: () => inboxClear.clear(shownInbox),
    /** "Leeren" that can still be undone, or null. */
    inboxClear,
  };
}
