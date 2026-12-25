/** Verifies that the preview sound follows the video's clock and is silent when it stands still. */
import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';
import { useSoundPlayback } from '../../components/EditorScreen/sound/useSoundPlayback';
import { WaStickerBridge } from '../../native/waSticker';

const uri = 'file:///sound.m4a';
let follow: ReturnType<typeof jest.spyOn>;
let play: ReturnType<typeof jest.spyOn>;
let stop: ReturnType<typeof jest.spyOn>;

beforeEach(() => {
  follow = jest.spyOn(WaStickerBridge, 'followSoundPreview').mockResolvedValue(undefined);
  play = jest.spyOn(WaStickerBridge, 'playSoundPreview').mockResolvedValue(undefined);
  stop = jest.spyOn(WaStickerBridge, 'stopSoundPreview').mockResolvedValue(undefined);
});
afterEach(() => { jest.restoreAllMocks(); });

it('starts where the picture is, pauses once with it and never loops on its own', async () => {
  const { result } = await renderHook(() => useSoundPlayback(uri, true));
  expect(play).not.toHaveBeenCalled();
  result.current(700);
  result.current(701);
  expect(follow.mock.calls).toEqual([[uri, 700]]);
  result.current(null);
  result.current(null);
  expect(follow.mock.calls).toEqual([[uri, 700], [uri, null]]);
  result.current(0);
  expect(follow).toHaveBeenLastCalledWith(uri, 0);
});

it('is silent without a sound and picks a new one up at the current position', async () => {
  const { result, rerender } = await renderHook(
    ({ sound }: { sound: string | null }) => useSoundPlayback(sound, true),
    { initialProps: { sound: null as string | null } },
  );
  expect(stop).toHaveBeenCalled();
  result.current(300);
  expect(follow).not.toHaveBeenCalled();
  await rerender({ sound: uri });
  result.current(900);
  expect(follow.mock.calls).toEqual([[uri, 900]]);
});

it('repeats by itself under a still picture or GIF', async () => {
  await renderHook(() => useSoundPlayback(uri, false));
  expect(play).toHaveBeenCalledWith(uri, true, 1);
});
