/** Verifies sound preview and microphone recording stop when the app leaves the foreground. */
import { afterEach, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { useRecorder } from '../../components/EditorScreen/sound/useRecorder';
import { DEFAULT_SOUND_EXTRAS, useStickerSound } from '../../components/EditorScreen/sound/useStickerSound';
import { WaStickerBridge } from '../../native/waSticker';
import type { EditorSoundDraft } from '../../types';

const saved = 'file:///cache/keep_sound.opus';
const original = 'file:///project/video.mp4';
const draft: EditorSoundDraft = {
  source: 'original',
  uri: null,
  placement: { linked: true, shiftMs: 0, fromMs: 0, toMs: 3000 },
  volume: 100,
  extras: DEFAULT_SOUND_EXTRAS,
};

afterEach(() => {
  jest.restoreAllMocks();
});

function captureAppStateListener() {
  const listeners: ((state: AppStateStatus) => void)[] = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, fn) => {
    listeners.push(fn);
    return {
      remove: () => {
        const idx = listeners.indexOf(fn);
        if (idx >= 0) listeners.splice(idx, 1);
      },
    };
  });
  return (state: AppStateStatus) => {
    for (const fn of [...listeners]) fn(state);
  };
}

it('stops editor sound preview on background and resumes when returning to foreground', async () => {
  const emit = captureAppStateListener();
  jest.spyOn(WaStickerBridge, 'getSoundInfo').mockResolvedValue({ hasSound: true, durationMs: 3000, peaks: [0.5] });
  const play = jest.spyOn(WaStickerBridge, 'playSoundPreview').mockResolvedValue(undefined);
  const stop = jest.spyOn(WaStickerBridge, 'stopSoundPreview').mockResolvedValue(undefined);

  await renderHook(() =>
    useStickerSound({
      videoDurationMs: 3000,
      animated: true,
      trimStartMs: 0,
      trimEndMs: 3000,
      speed: 1,
      playback: 'loop',
      reverse: false,
      playing: true,
      ownSoundUri: original,
      restored: draft,
      savedSoundUri: saved,
    })
  );

  await waitFor(() => expect(play).toHaveBeenCalledWith(saved, true, 1));
  stop.mockClear();
  play.mockClear();

  await act(async () => {
    emit('background');
  });
  expect(stop).toHaveBeenCalledTimes(1);
  expect(play).not.toHaveBeenCalled();

  await act(async () => {
    emit('active');
  });
  expect(play).toHaveBeenCalledWith(saved, true, 1);
});

it('cancels an active microphone recording when the app goes to background', async () => {
  const emit = captureAppStateListener();
  jest.spyOn(WaStickerBridge, 'requestMicPermission').mockResolvedValue(true);
  jest.spyOn(WaStickerBridge, 'startSoundRecording').mockResolvedValue(undefined);
  const cancel = jest.spyOn(WaStickerBridge, 'cancelSoundRecording').mockResolvedValue(undefined);

  const { result } = await renderHook(() => useRecorder({ onRecorded: jest.fn(), onHint: jest.fn() }));
  // First press grants permission, second press starts holding/recording.
  await act(async () => {
    await result.current.press();
  });
  await act(async () => {
    await result.current.press();
  });
  expect(result.current.phase).toBe('holding');
  cancel.mockClear();

  await act(async () => {
    emit('background');
  });
  expect(result.current.phase).toBe('idle');
  expect(cancel).toHaveBeenCalledTimes(1);
});
