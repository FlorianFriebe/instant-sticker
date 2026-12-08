/** Where the pipette reads colours: the photo itself, or for a video or GIF one frame at the playhead. */
import { useRef } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import type { LoadedMedia } from '../../../types';

/**
 * `sample(nx, ny)` for the canvas pipette. A video or GIF is turned into one still frame
 * at `atMs` the first time it is needed (again when the media or the time changes).
 */
export function usePipetteSample(media: LoadedMedia, atMs: number) {
  const still = useRef<{ key: string; uri: Promise<string> } | null>(null);
  const frameUri = (): Promise<string> => {
    if (media.kind === 'static') return Promise.resolve(media.uri);
    const key = `${media.uri}|${Math.round(atMs)}`;
    if (still.current?.key !== key) {
      still.current = {
        key,
        uri: WaStickerBridge.extractStillFrame(media.uri, media.kind, atMs).then((m) => m.uri),
      };
    }
    return still.current.uri;
  };
  return async (nx: number, ny: number) => WaStickerBridge.sampleColor(await frameUri(), nx, ny);
}
