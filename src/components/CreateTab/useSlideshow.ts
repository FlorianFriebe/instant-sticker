/** "Als Animation" in the gallery selection: photos in tap order become one animated sticker in the editor. */
import { useState } from 'react';
import { logHandledError } from '../../native/crashLog';
import { WaStickerBridge } from '../../native/waSticker';
import type { LoadedMedia } from '../../types';
import { showError } from '../ui/appDialog';

export function useSlideshow(onSelectMedia: (media: LoadedMedia) => void) {
  const [making, setMaking] = useState(false);
  /** Resolves true when the editor opened with the new animation, false on error or while another run is busy. */
  const make = async (uris: string[]): Promise<boolean> => {
    if (making) return false;
    setMaking(true);
    try {
      onSelectMedia(await WaStickerBridge.createSlideshow(uris));
      return true;
    } catch (e) {
      logHandledError('Animation aus Fotos', e);
      showError('Animation nicht erstellt', e, 'Versuch es mit weniger Fotos.');
      return false;
    } finally {
      setMaking(false);
    }
  };
  return { make, making };
}
