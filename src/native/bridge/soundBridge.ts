/** Sticker sounds (#343): look at a source's sound, build a WhatsApp sticker sound, put it on a sticker. */
import type { BuiltStickerSound, SoundInfo, StickerSoundOptions } from '../../types';
import { NativeWaSticker, requireNative } from './nativeModule';

const NO_SOUND: SoundInfo = { hasSound: false, durationMs: 0, peaks: [] };

export const soundBridge = {
  /** Sound, length and waveform of a source; "no sound" outside Android or when unreadable. */
  async getSoundInfo(uri: string, buckets = 64): Promise<SoundInfo> {
    if (!NativeWaSticker) return NO_SOUND;
    try {
      return await NativeWaSticker.getSoundInfo(uri, Math.max(1, Math.round(buckets)));
    } catch {
      return NO_SOUND;
    }
  },

  /** Builds the sound (at most 10 s, Opus or m4a); null when the source has no sound. */
  async buildStickerSound(options: StickerSoundOptions): Promise<BuiltStickerSound | null> {
    return requireNative().buildStickerSound({
      ...options,
      startMs: Math.round(options.startMs),
      endMs: Math.round(options.endMs),
    });
  },

  /** Puts a built sound on a saved sticker, or removes it with null; false when it could not be added. */
  async setStickerSound(packId: string, fileName: string, soundUri: string | null): Promise<boolean> {
    return requireNative().setStickerSound(packId, fileName, soundUri);
  },
};
