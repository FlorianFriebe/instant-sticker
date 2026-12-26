/**
 * "Nur ausgewählte Fotos" (Android 14+): the app then sees just those, so Sticker-Magnet misses
 * every new screenshot. Says so when the Magnet goes on, and asks Android for all photos again.
 */
import { Linking } from 'react-native';
import { showDialog } from '../components/ui/appDialog';
import { logHandledError } from '../native/crashLog';
import { WaStickerBridge } from '../native/waSticker';
import type { MediaAccess } from '../types';

/** A permission answer faster than this means Android showed no dialog. */
const NO_DIALOG_MS = 400;

/** Asks for all photos; without a dialog (refused for good) Android's app settings open instead. */
export async function askForAllPhotos(): Promise<MediaAccess> {
  const asked = Date.now();
  const access = await WaStickerBridge.requestAllMedia();
  if (access !== 'full' && Date.now() - asked < NO_DIALOG_MS) await Linking.openSettings();
  return access;
}

/** After the Magnet was switched on: says why it would catch nothing. */
export async function warnAboutSinglePhotos(): Promise<void> {
  if ((await WaStickerBridge.getMediaAccess()) !== 'partial') return;
  showDialog({
    title: 'Neue Screenshots sind nicht sichtbar',
    message: 'Du hast nur einzelne Fotos freigegeben. Der Sticker-Magnet braucht Zugriff auf alle Fotos.',
    buttons: [
      {
        label: 'Alle Fotos erlauben',
        onPress: () => void askForAllPhotos().catch((e: unknown) => logHandledError('Alle Fotos erlauben', e)),
      },
      { label: 'Später', kind: 'secondary' },
    ],
  });
}
