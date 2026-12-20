/** Recognises WhatsApp refusing a pack because of a sticker sound, and the dialog offered then. */
import type { DialogRequest } from '../components/ui/appDialog';

/** True when [err] is WhatsApp's validation error and its text mentions a sound. */
export function isSoundRejection(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const { code, message } = err as { code?: unknown; message?: unknown };
  return code === 'WA_VALIDATION_ERR' && typeof message === 'string' && /sound/i.test(message);
}

/** The "Ohne Ton hinzufügen" dialog; [onWithoutSound] retries the pack without sounds. */
export function soundRejectionDialog(onWithoutSound: () => void): DialogRequest {
  return {
    title: 'WhatsApp nimmt den Ton nicht an',
    message: 'Du kannst das Pack ohne Ton hinzufügen. Die Sticker bleiben in der App mit Ton.',
    tone: 'sound',
    buttons: [
      { label: 'Ohne Ton hinzufügen', onPress: onWithoutSound },
      { label: 'Abbrechen', kind: 'secondary' },
    ],
  };
}
