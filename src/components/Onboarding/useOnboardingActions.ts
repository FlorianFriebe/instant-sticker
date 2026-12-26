import { warnAboutSinglePhotos } from '../../app/photoAccess';
import { WaStickerBridge } from '../../native/waSticker';
import { showError, showInfo } from '../ui/appDialog';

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
      const running = await WaStickerBridge.setWatcherRunning(true);
      onWatcherChanged(running);
      if (running) await warnAboutSinglePhotos();
    } catch (err) {
      showError('Sticker-Magnet nicht umgeschaltet', err, 'Prüf, ob die App Fotos lesen und Mitteilungen zeigen darf.');
    }
  };

  const addQuickTile = async () => {
    try {
      const status = await WaStickerBridge.requestAddQuickTile();
      if (status === 'manual') {
        showInfo(
          'Kachel hinzufügen',
          'Zieh die Schnelleinstellungen herunter, tippe auf den Stift und zieh „Sticker-Magnet“ hinein.'
        );
      }
    } catch (err) {
      showError('Kachel nicht hinzugefügt', err, 'Du kannst sie in den Schnelleinstellungen über den Stift selbst hinzufügen.');
    }
  };

  const finish = () => WaStickerBridge.setOnboardingDone(true).catch(() => {});

  return { requestGallery, enableWatcher, addQuickTile, finish };
}
