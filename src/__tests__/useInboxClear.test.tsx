/** "Leeren" of the captures: hidden at once, undo within 3 s, captures caught meanwhile stay. */
import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { useInboxClear } from '../app/useInboxClear';
import { noticeMs } from '../app/noticeTime';
import { showError } from '../components/ui/appDialog';
import { WaStickerBridge } from '../native/waSticker';
import type { LoadedMedia } from '../types';

jest.mock('../components/ui/appDialog', () => ({ showError: jest.fn() }));

const capture = (uri: string) => ({ uri }) as LoadedMedia;
const A = capture('a');
const B = capture('b');
const NEW = capture('new');

let native: LoadedMedia[];
let clearAll: jest.SpiedFunction<typeof WaStickerBridge.clearCapturedInbox>;
let removeOne: jest.SpiedFunction<typeof WaStickerBridge.removeCapturedItem>;

beforeEach(() => {
  jest.useFakeTimers();
  native = [A, B];
  jest.spyOn(WaStickerBridge, 'getCapturedInbox').mockImplementation(async () => native);
  clearAll = jest.spyOn(WaStickerBridge, 'clearCapturedInbox').mockResolvedValue(undefined as never);
  removeOne = jest.spyOn(WaStickerBridge, 'removeCapturedItem').mockResolvedValue(undefined as never);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  jest.mocked(showError).mockClear();
});

async function setup() {
  const reload = jest.fn(async () => {});
  const { result } = await renderHook(() => useInboxClear(reload));
  return { result, reload };
}

it('hides at once and removes after the undo time', async () => {
  const { result, reload } = await setup();
  await act(async () => result.current.clear([A, B]));
  expect(result.current.visible([A, B])).toEqual([]);
  expect(clearAll).not.toHaveBeenCalled();
  await act(async () => { await jest.advanceTimersByTimeAsync(noticeMs('long')); });
  expect(clearAll).toHaveBeenCalledTimes(1);
  expect(reload).toHaveBeenCalledTimes(1);
  expect(result.current.pending).toBeNull();
});

it('undo brings everything back and removes nothing', async () => {
  const { result } = await setup();
  const inbox = [A, B];
  await act(async () => result.current.clear(inbox));
  await act(async () => result.current.undo());
  await act(async () => { await jest.advanceTimersByTimeAsync(noticeMs('long') * 2); });
  expect(clearAll).not.toHaveBeenCalled();
  expect(removeOne).not.toHaveBeenCalled();
  expect(result.current.visible(inbox)).toBe(inbox);
});

it('keeps a capture that arrived after "Leeren"', async () => {
  const { result } = await setup();
  await act(async () => result.current.clear([A, B]));
  native = [NEW, A, B];
  expect(result.current.visible(native)).toEqual([NEW]);
  await act(async () => { await jest.advanceTimersByTimeAsync(noticeMs('long')); });
  expect(clearAll).not.toHaveBeenCalled();
  expect(removeOne.mock.calls).toEqual([['a'], ['b']]);
});

it('shows the captures again and says so when removing fails', async () => {
  clearAll.mockRejectedValue(new Error('voll'));
  const { result } = await setup();
  await act(async () => result.current.clear([A, B]));
  await act(async () => result.current.commit());
  expect(showError).toHaveBeenCalledTimes(1);
  expect(result.current.visible([A, B])).toEqual([A, B]);
});

it('a second "Leeren" finishes the first', async () => {
  const { result } = await setup();
  await act(async () => result.current.clear([A]));
  await act(async () => result.current.clear([B]));
  expect(removeOne.mock.calls).toEqual([['a']]);
  expect(result.current.pending?.uris).toEqual(['b']);
});
