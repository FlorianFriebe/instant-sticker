import { Alert } from 'react-native';
import { WaStickerBridge } from '../../native/waSticker';

/** Native steps behind the onboarding buttons; errors become short alerts. */
export function useOnboardingActions(onWatcherChanged: (running: boolean) => void) {
  const requestGallery = async () => {
    try {
      await WaStickerBridge.requestMediaPermissions();
    } catch {
      // Outside Android or dismissed: the gallery asks again later.
    }
  };

  const enableWatcher = async () => {
    try {
      onWatcherChanged(await WaStickerBridge.setWatcherRunning(true));
    } catch (err) {
      Alert.alert('Sticker-Magnet', err instanceof Error ? err.message : String(err));
    }
  };

  const addQuickTile = async () => {
    try {
      const status = await WaStickerBridge.requestAddQuickTile();
      if (status === 'manual') {
        Alert.alert(
          'Kachel hinzufügen',
          'Zieh die Schnellstartleiste herunter, tippe auf den Stift und zieh „Sticker-Magnet“ hinein.'
        );
      }
    } catch (err) {
      Alert.alert('Kachel', err instanceof Error ? err.message : String(err));
    }
  };

  const finish = () => WaStickerBridge.setOnboardingDone(true).catch(() => {});

  return { requestGallery, enableWatcher, addQuickTile, finish };
}
