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

  /** "Ton → Datei": one audio file from the system picker (a cached copy), or null when cancelled. */
  async pickAudioFile(): Promise<string | null> {
    return requireNative().pickAudioFile();
  },

  /** Plays a sound for the preview (one at a time); quiet outside Android. */
  async playSoundPreview(uri: string, loop: boolean, volume = 1): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.playSoundPreview(uri, loop, Math.max(0, Math.min(1, volume)));
  },

  /** Keeps the preview sound at [positionMs] of the running picture; null = the picture stands still. */
  async followSoundPreview(uri: string, positionMs: number | null): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.followSoundPreview(uri, positionMs ?? -1);
  },

  async stopSoundPreview(): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.stopSoundPreview();
  },

  /** "Aufnahme" (#345): asks for the microphone once; false outside Android or when refused. */
  async requestMicPermission(): Promise<boolean> {
    if (!NativeWaSticker) return false;
    return NativeWaSticker.requestMicPermission();
  },

  async startSoundRecording(): Promise<void> {
    await requireNative().startSoundRecording();
  },

  /** Level 0..1 and time since the start, for the bouncing wave and the timer. */
  async getRecordingLevel(): Promise<{ level: number; elapsedMs: number }> {
    if (!NativeWaSticker) return { level: 0, elapsedMs: 0 };
    return NativeWaSticker.getRecordingLevel();
  },

  /** Ends the recording: its file uri, or null when it could not be kept. */
  async stopSoundRecording(): Promise<string | null> {
    return requireNative().stopSoundRecording();
  },

  async cancelSoundRecording(): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.cancelSoundRecording();
  },

  async refreshWhatsAppSoundSupport(): Promise<void> {
    await NativeWaSticker?.refreshWhatsAppSoundSupport();
  },

  /** Returns the app package for an unshown warning, or null. */
  async claimStickerSoundWarning(packId: string, activating: boolean): Promise<string | null> {
    if (!NativeWaSticker) return null;
    return NativeWaSticker.claimStickerSoundWarning(packId, activating);
  },

  async stickerSound(packId: string, fileName: string) {
    return NativeWaSticker?.stickerSound(packId, fileName) ?? null;
  },

  async stageStickerSound(packId: string, fileName: string): Promise<string | null> {
    return requireNative().stageStickerSound(packId, fileName);
  },

  async removeStickerSound(packId: string, fileName: string): Promise<string | null> {
    return requireNative().removeStickerSound(packId, fileName);
  },

  async restoreRemovedStickerSound(packId: string, fileName: string, uri: string): Promise<boolean> {
    return requireNative().restoreRemovedStickerSound(packId, fileName, uri);
  },

  /** Puts a built sound on a saved sticker, or removes it with null; false when it could not be added. */
  async setStickerSound(packId: string, fileName: string, soundUri: string | null): Promise<boolean> {
    return requireNative().setStickerSound(packId, fileName, soundUri);
  },
};
