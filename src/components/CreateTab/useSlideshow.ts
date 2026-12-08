/** "Als Animation" in the gallery selection: photos in tap order become one animated sticker in the editor. */
import { useState } from 'react';
import { Alert } from 'react-native';
import { errorMessage } from '../../errorMessage';
import { logHandledError } from '../../native/crashLog';
import { WaStickerBridge } from '../../native/waSticker';
import type { LoadedMedia } from '../../types';

export function useSlideshow(onSelectMedia: (media: LoadedMedia) => void) {
  const [making, setMaking] = useState(false);
  const make = async (uris: string[]) => {
    if (making) return;
    setMaking(true);
    try {
      onSelectMedia(await WaStickerBridge.createSlideshow(uris));
    } catch (e) {
      logHandledError('Animation aus Fotos', e);
      Alert.alert('Animation', errorMessage(e));
    } finally {
      setMaking(false);
    }
  };
  return { make, making };
}
