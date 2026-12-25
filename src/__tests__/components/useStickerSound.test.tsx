/** Verifies restored editor sound recipes and exact preserved attachments. */
import { afterEach, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { DEFAULT_SOUND_EXTRAS, soundOptions, useStickerSound } from '../../components/EditorScreen/sound/useStickerSound';
import { WaStickerBridge } from '../../native/waSticker';
import type { EditorSoundDraft } from '../../types';

const saved = 'file:///cache/keep_sound.opus';
const original = 'file:///project/video.mp4';
const draft: EditorSoundDraft = {
  source: 'original', uri: null,
  placement: { linked: true, shiftMs: 0, fromMs: 0, toMs: 3000 },
  volume: 65, extras: { ...DEFAULT_SOUND_EXTRAS, pitch: 2 },
};
const input = {
  videoDurationMs: 3000, animated: true, trimStartMs: 0, trimEndMs: 3000,
  speed: 1, playback: 'loop' as const, reverse: false, playing: false, ownSoundUri: original,
};
const found = { hasSound: true, durationMs: 3000, peaks: [0.5] };
afterEach(() => { jest.restoreAllMocks(); });

it('restores Original and the recipe but reuses the saved bytes until edited', async () => {
  jest.spyOn(WaStickerBridge, 'getSoundInfo').mockResolvedValue(found);
  const build = jest.spyOn(WaStickerBridge, 'buildStickerSound').mockResolvedValue({
    uri: 'file:///new.opus', durationMs: 3000, sizeBytes: 100, extension: 'opus',
  });
  const { result } = await renderHook(() => useStickerSound({ ...input, restored: draft, savedSoundUri: saved }));
  await waitFor(() => expect(result.current.builtUri).toBe(saved));
  expect(result.current.source).toBe('original');
  expect(result.current.draft).toEqual(draft);
  expect(await result.current.forSave()).toBe(saved);
  expect(build).not.toHaveBeenCalled();
  await act(() => result.current.setVolume(45));
  expect(await result.current.forSave()).toBe('file:///new.opus');
  expect(build).toHaveBeenCalledWith(expect.objectContaining({ uri: original, volume: 45, pitch: 2 }));
});

it('does not resurrect a removed pack attachment', async () => {
  jest.spyOn(WaStickerBridge, 'getSoundInfo').mockResolvedValue(found);
  const { result } = await renderHook(() => useStickerSound({ ...input, restored: draft, savedSoundUri: null }));
  await waitFor(() => expect(result.current.hasOwnSound).toBe(true));
  expect(result.current.source).toBe('off');
  expect(await result.current.forSave()).toBeNull();
});

it('falls back to the staged attachment when its original source is missing', async () => {
  jest.spyOn(WaStickerBridge, 'getSoundInfo').mockImplementation(async (uri) => uri === saved
    ? found : { hasSound: false, durationMs: 0, peaks: [] });
  const { result } = await renderHook(() => useStickerSound({ ...input, restored: draft, savedSoundUri: saved }));
  await waitFor(() => expect(result.current.builtUri).toBe(saved));
  expect(result.current.source).toBe('file');
  expect(result.current.draft.baked).toBe(true);
  expect(await result.current.forSave()).toBe(saved);
  await act(async () => { await result.current.choose('off'); });
  expect(await result.current.forSave()).toBeNull();
});

it('fills a new sound up to the length of the picture, but leaves a finished sticker sound alone', () => {
  const placement = { linked: true, shiftMs: 0, fromMs: 0, toMs: 3000 };
  const animated = { ...input, trimStartMs: 500, trimEndMs: 2750 };
  const recipe = (extra: object) => soundOptions(original, found, placement, { ...animated, ...extra }, 100, DEFAULT_SOUND_EXTRAS);
  expect(recipe({})).toMatchObject({ lengthMs: 2250 });
  expect(recipe({ baked: true })).not.toHaveProperty('lengthMs');
  expect(recipe({ animated: false })).not.toHaveProperty('lengthMs');
});

it('counts the volume points of a still image from the start of its window', () => {
  const window = { linked: true, shiftMs: 0, fromMs: 1000, toMs: 3000 };
  const volumePoints = [{ ms: 1500, value: 40 }];
  const recipe = (extra: object) => soundOptions(original, { ...found, durationMs: 5000 }, window, { ...input, animated: false, volumePoints, ...extra }, 100, DEFAULT_SOUND_EXTRAS);
  expect(recipe({})).toMatchObject({ startMs: 1000, endMs: 3000, volumePoints: [{ ms: 500, value: 40 }] });
  expect(recipe({})).not.toHaveProperty('tempoPoints');
});
