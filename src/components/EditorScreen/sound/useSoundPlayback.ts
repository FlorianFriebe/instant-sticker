/**
 * Plays the built sticker sound with the preview: under a video it follows the picture's clock
 * (#417), otherwise it repeats on its own.
 */
import { useCallback, useEffect, useRef } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import { needsSync, type SoundFollowState } from './soundClock';

const quiet = () => {};

/**
 * [uri] is the sound to hear, or null for silence. [followsPicture]: a video preview reports its
 * run through the returned function: the position (ms) in the sticker, or null while it stands still.
 */
export function useSoundPlayback(uri: string | null, followsPicture: boolean) {
  const current = useRef<string | null>(null);
  const last = useRef<SoundFollowState | null>(null);

  useEffect(() => {
    current.current = uri;
    last.current = null;
    if (!uri) void WaStickerBridge.stopSoundPreview().catch(quiet);
    else if (!followsPicture) void WaStickerBridge.playSoundPreview(uri, true, 1).catch(quiet);
  }, [uri, followsPicture]);
  useEffect(() => () => { void WaStickerBridge.stopSoundPreview().catch(quiet); }, []);

  return useCallback((positionMs: number | null) => {
    const sound = current.current;
    if (!sound) return;
    if (positionMs === null) {
      if (last.current) void WaStickerBridge.followSoundPreview(sound, null).catch(quiet);
      last.current = null;
      return;
    }
    const now = Date.now();
    if (!needsSync(last.current, positionMs, now)) return;
    last.current = { positionMs, atMs: now };
    void WaStickerBridge.followSoundPreview(sound, positionMs).catch(quiet);
  }, []);
}
