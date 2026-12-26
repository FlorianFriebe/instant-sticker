import { useRef, useState } from 'react';
import { errorMessage } from '../errorMessage';
import { WaStickerBridge } from '../native/waSticker';
import { Motion } from '../theme';
import type { LoadedMedia } from '../types';
import { noticeMs } from './noticeTime';

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Shown while the clipboard is read and copied (a video can take a moment). */
export const CLIPBOARD_READING = 'Zwischenablage wird gelesen …';
/** Shown when the clipboard holds no image, GIF or video. */
export const CLIPBOARD_EMPTY =
  'Kein Bild in der Zwischenablage. Erst ein Bild, GIF oder Video kopieren (lange drücken › Kopieren).';

/**
 * "Aus Zwischenablage" with visible feedback: a notice while reading, the editor when something
 * was found, otherwise a notice that says why nothing opened.
 */
export function useClipboardSticker(onMedia: (media: LoadedMedia) => void) {
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busy = useRef(false);

  const show = (message: string | null, hideAfterMs?: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setNotice(message);
    if (message && hideAfterMs) timer.current = setTimeout(() => setNotice(null), hideAfterMs);
  };

  const openClipboard = async () => {
    if (busy.current) return;
    busy.current = true;
    show(CLIPBOARD_READING);
    try {
      // The "Neuer Sticker" sheet is its own window: wait until the app has focus again.
      await wait(Motion.clipboardFocusMs);
      let media = await WaStickerBridge.getClipboardMedia();
      if (!media) {
        await wait(Motion.clipboardFocusMs);
        media = await WaStickerBridge.getClipboardMedia();
      }
      if (media) {
        show(null);
        onMedia(media);
      } else {
        show(CLIPBOARD_EMPTY, noticeMs('long'));
      }
    } catch (err: unknown) {
      show(`Einfügen fehlgeschlagen: ${errorMessage(err)}`, noticeMs('long'));
    } finally {
      busy.current = false;
    }
  };

  return { notice, openClipboard };
}
