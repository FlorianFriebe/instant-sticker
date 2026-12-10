import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { errorMessage } from '../errorMessage';
import { logHandledError } from '../native/crashLog';
import { WaStickerBridge } from '../native/waSticker';
import type { LoadedMedia, OverlaySettings } from '../types';

/** "Sticker-Magnet": captured inbox, watcher on/off, its settings and the quick tile. */
export function useStickerCatch() {
  const [capturedInbox, setCapturedInbox] = useState<LoadedMedia[]>([]);
  const [watcherRunning, setWatcherRunning] = useState(false);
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
      Alert.alert('Sticker-Magnet', errorMessage(err));
    }
  };

  const addQuickTile = async () => {
    try {
      const status = await WaStickerBridge.requestAddQuickTile();
      if (status === 'added') {
        Alert.alert(
          'Kachel hinzugefügt',
          '„Sticker-Magnet“ ist jetzt in deiner Samsung-Schnellstartleiste.'
        );
      } else if (status === 'already_added') {
        Alert.alert(
          'Bereits vorhanden',
          'Die Kachel „Sticker-Magnet“ ist schon in deiner Schnellstartleiste.'
        );
      }
    } catch (err: unknown) {
      Alert.alert('Kachel-Fehler', errorMessage(err));
    }
  };

  const changeSettings = async (next: OverlaySettings) => {
    setOverlaySettings(next);
    await WaStickerBridge.updateOverlaySettings(next);
  };

  const removeInboxItem = async (uri: string) => {
    await WaStickerBridge.removeCapturedItem(uri);
    await refreshInboxAndSettings();
  };

  const clearInbox = async () => {
    await WaStickerBridge.clearCapturedInbox();
    await refreshInboxAndSettings();
  };

  return {
    capturedInbox,
    watcherRunning,
    setWatcherRunning,
    overlaySettings,
    refreshInboxAndSettings,
    toggleWatcher,
    addQuickTile,
    changeSettings,
    removeInboxItem,
    clearInbox,
  };
}
