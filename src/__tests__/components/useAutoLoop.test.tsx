/** Verifies when "Start und Ende erkennen" searches and sets the trim. */
import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useAutoLoop } from '../../components/EditorScreen/trim/useAutoLoop';
import type { EditorSettings } from '../../components/EditorScreen/useEditorSettings';
import { WaStickerBridge } from '../../native/waSticker';
import type { LoadedMedia, LoopRange, MediaKind } from '../../types';

const crop = { x: 0.1, y: 0.2, width: 0.5, height: 0.5 };
const loop: LoopRange = { startMs: 700, endMs: 2300 };
const setTrimRange = jest.fn();

const settings = (trimStartMs = 0, trimEndMs = 4000) =>
  ({ autoCropDone: true, crop, trimStartMs, trimEndMs, setTrimRange }) as unknown as EditorSettings;
const media = (kind: MediaKind) => ({ kind, uri: `file:///${kind}` }) as LoadedMedia;

beforeEach(() => {
  setTrimRange.mockClear();
  jest.spyOn(WaStickerBridge, 'getAppValue').mockResolvedValue(null);
});
afterEach(() => { jest.restoreAllMocks(); });

it.each<MediaKind>(['video', 'gif'])('sets one run for a %s', async (kind) => {
  const detect = jest.spyOn(WaStickerBridge, 'detectLoop').mockResolvedValue(loop);
  await renderHook(() => useAutoLoop(settings(), media(kind)));
  await waitFor(() => expect(setTrimRange).toHaveBeenCalledWith(700, 2300));
  expect(detect).toHaveBeenCalledWith(`file:///${kind}`, crop, 0);
});

it('leaves images, reopened stickers and the switched-off setting alone', async () => {
  const detect = jest.spyOn(WaStickerBridge, 'detectLoop').mockResolvedValue(loop);
  await renderHook(() => useAutoLoop(settings(), media('static')));
  await renderHook(() => useAutoLoop(settings(), media('gif'), true));
  jest.spyOn(WaStickerBridge, 'getAppValue').mockResolvedValue('0');
  await renderHook(() => useAutoLoop(settings(), media('video')));
  await act(async () => {});
  expect(detect).not.toHaveBeenCalled();
});

it('keeps a trim that was changed while searching', async () => {
  let finish: (range: LoopRange) => void = () => {};
  jest.spyOn(WaStickerBridge, 'detectLoop').mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  const { rerender } = await renderHook(
    ({ end }: { end: number }) => useAutoLoop(settings(0, end), media('video')),
    { initialProps: { end: 4000 } },
  );
  await rerender({ end: 1500 });
  await act(async () => finish(loop));
  expect(setTrimRange).not.toHaveBeenCalled();
});

it('searches by hand from the line on, sets the handles and says when nothing is there', async () => {
  const detect = jest.spyOn(WaStickerBridge, 'detectLoop').mockResolvedValue(null);
  const { result } = await renderHook(() => useAutoLoop(settings(), media('gif')));
  await waitFor(() => expect(detect).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(result.current.status).toBe('idle'));

  await act(async () => result.current.search());
  expect(result.current.status).toBe('none');
  detect.mockResolvedValue(loop);
  await act(async () => result.current.search(1200));
  expect(detect).toHaveBeenLastCalledWith('file:///gif', crop, 1200);
  expect(result.current.status).toBe('found');
  expect(setTrimRange).toHaveBeenCalledWith(700, 2300);
});
