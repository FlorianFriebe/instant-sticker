import { Linking } from 'react-native';

const MARKET_URL = 'market://details?id=com.whatsapp';
const WEB_URL = 'https://play.google.com/store/apps/details?id=com.whatsapp';

/** Opens WhatsApp in the Play Store app, or in the browser without Play Store. */
export async function openWhatsAppStore(): Promise<void> {
  try {
    await Linking.openURL(MARKET_URL);
  } catch {
    await Linking.openURL(WEB_URL).catch(() => {});
  }
}
