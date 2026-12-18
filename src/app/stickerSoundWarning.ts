/** Warns once per installed WhatsApp version when sticker sounds are not supported yet. */
import { Linking } from 'react-native';
import { WaStickerBridge } from '../native/waSticker';
import { showDialog } from '../components/ui/appDialog';

export async function warnAboutStickerSound(packId: string, activating = false): Promise<void> {
  const packageName = await WaStickerBridge.claimStickerSoundWarning(packId, activating).catch(() => null);
  if (!packageName) return;
  if (packageName === 'com.whatsapp.w4b') {
    showDialog({
      title: 'WhatsApp Business spielt den Ton noch nicht',
      message: 'Das Pack kommt ohne Ton an. Mit dem normalen WhatsApp hörst du den Ton.',
      tone: 'sound',
      buttons: [{ label: 'OK' }],
    });
    return;
  }
  showDialog({
    title: 'WhatsApp spielt den Ton noch nicht',
    message: 'Aktualisiere WhatsApp, dann hörst du den Ton. Der Sticker funktioniert schon jetzt, nur ohne Ton.',
    tone: 'sound',
    buttons: [
      {
        label: 'WhatsApp aktualisieren',
        onPress: () => {
          void Linking.openURL(`market://details?id=${packageName}`).catch(() =>
            Linking.openURL(`https://play.google.com/store/apps/details?id=${packageName}`).catch(() => {})
          );
        },
      },
      { label: 'OK', kind: 'secondary' },
    ],
  });
}
