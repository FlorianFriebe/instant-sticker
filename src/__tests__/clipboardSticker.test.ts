import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { CLIPBOARD_EMPTY, CLIPBOARD_READING, useClipboardSticker } from '../app/useClipboardSticker';
import { WaStickerBridge } from '../native/waSticker';
import type { LoadedMedia } from '../types';

jest.mock('../native/waSticker', () => ({ WaStickerBridge: { getClipboardMedia: jest.fn() } }));
const getClipboardMedia = WaStickerBridge.getClipboardMedia as jest.MockedFunction<typeof WaStickerBridge.getClipboardMedia>;

const photo = { uri: 'file:///clip.png', kind: 'image', width: 10, height: 10 } as unknown as LoadedMedia;

beforeEach(() => {
  jest.useFakeTimers();
  getClipboardMedia.mockReset();
});
afterEach(() => {
  jest.useRealTimers();
});

async function run(onMedia: (media: LoadedMedia) => void) {
  const hook = await renderHook(() => useClipboardSticker(onMedia));
  let done: Promise<void> = Promise.resolve();
  await act(async () => {
    done = hook.result.current.openClipboard();
  });
  return { hook, done };
}

test('shows a reading notice, then opens the media', async () => {
  getClipboardMedia.mockResolvedValue(photo);
  const onMedia = jest.fn();
  const { hook, done } = await run(onMedia);
  expect(hook.result.current.notice).toBe(CLIPBOARD_READING);
  await act(async () => {
    await jest.runAllTimersAsync();
    await done;
  });
  expect(onMedia).toHaveBeenCalledWith(photo);
  expect(hook.result.current.notice).toBeNull();
});

test('tries twice, then says the clipboard is empty', async () => {
  getClipboardMedia.mockResolvedValue(null);
  const onMedia = jest.fn();
  const { hook, done } = await run(onMedia);
  await act(async () => {
    await jest.advanceTimersByTimeAsync(1000);
    await done;
  });
  expect(getClipboardMedia).toHaveBeenCalledTimes(2);
  expect(onMedia).not.toHaveBeenCalled();
  expect(hook.result.current.notice).toBe(CLIPBOARD_EMPTY);
});

test('a second read finds what the first missed (window had no focus yet)', async () => {
  getClipboardMedia.mockResolvedValueOnce(null).mockResolvedValueOnce(photo);
  const onMedia = jest.fn();
  const { done } = await run(onMedia);
  await act(async () => {
    await jest.runAllTimersAsync();
    await done;
  });
  expect(onMedia).toHaveBeenCalledWith(photo);
});

test('an error stays visible as a notice', async () => {
  getClipboardMedia.mockRejectedValue(new Error('kaputt'));
  const { hook, done } = await run(jest.fn());
  await act(async () => {
    await jest.advanceTimersByTimeAsync(400);
    await done;
  });
  expect(hook.result.current.notice).toBe('Einfügen fehlgeschlagen: kaputt');
});
