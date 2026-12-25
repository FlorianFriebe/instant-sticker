/** Checks that the recorder answers at once and never leaves the microphone open, however slow Android is. */
import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { useRecorder } from '../../components/EditorScreen/sound/useRecorder';
import { WaStickerBridge } from '../../native/waSticker';

let calls: string[] = [];
let opened: () => void = () => {};
let refuse: () => void = () => {};
const onRecorded = jest.fn<(uri: string) => Promise<void> | void>();
const onProblem = jest.fn();

beforeEach(() => {
  calls = [];
  onRecorded.mockReset();
  onProblem.mockReset();
  jest.spyOn(WaStickerBridge, 'requestMicPermission').mockResolvedValue(true);
  // The microphone opens slowly.
  jest.spyOn(WaStickerBridge, 'startSoundRecording').mockImplementation(() => {
    calls.push('start');
    return new Promise<void>((done, fail) => {
      opened = () => { calls.push('open'); done(); };
      refuse = () => fail(new Error('busy'));
    });
  });
  jest.spyOn(WaStickerBridge, 'stopSoundRecording').mockImplementation(async () => { calls.push('stop'); return 'file:///r.m4a'; });
  jest.spyOn(WaStickerBridge, 'cancelSoundRecording').mockImplementation(async () => { calls.push('cancel'); });
});
afterEach(() => { jest.restoreAllMocks(); });

const setup = () => renderHook(() => useRecorder({ onRecorded, onProblem }));

it('shows the recording before the microphone is open', async () => {
  const { result } = await setup();
  await act(async () => { void result.current.press(); });
  expect(calls).toEqual(['start']);
  expect(result.current.phase).toBe('holding');
  await act(async () => { result.current.release(); });
  expect(result.current.phase).toBe('locked');
});

it('closes the microphone after it opened, when the recording was thrown away or stopped before', async () => {
  const { result } = await setup();
  await act(async () => { void result.current.press(); });
  await act(async () => { result.current.cancel(); });
  expect(result.current.phase).toBe('idle');
  expect(calls).toEqual(['start']);
  await act(async () => { opened(); });
  expect(calls).toEqual(['start', 'open', 'cancel']);

  await act(async () => { void result.current.press(); });
  await act(async () => { result.current.stop(); });
  await act(async () => { opened(); });
  expect(calls.slice(3)).toEqual(['start', 'open', 'stop']);
  expect(onRecorded).toHaveBeenCalledWith('file:///r.m4a');
});

it('stays on screen until the sound is taken over, and comes back when that fails', async () => {
  let taken: (ok: boolean) => void = () => {};
  onRecorded.mockImplementation(() => new Promise<void>((done, fail) => { taken = (ok) => (ok ? done() : fail(new Error('unreadable'))); }));
  const { result } = await setup();
  for (const ok of [true, false]) {
    await act(async () => { void result.current.press(); });
    await act(async () => { opened(); });
    await act(async () => { result.current.stop(); });
    expect(result.current.phase).toBe('saving');
    // A second tap meanwhile changes nothing.
    await act(async () => { void result.current.press(); });
    await act(async () => { taken(ok); });
    expect(result.current.phase).toBe('idle');
    expect(onProblem).toHaveBeenCalledTimes(ok ? 0 : 1);
  }
});

it('closes the microphone when the editor closes while it opens', async () => {
  const { result, unmount } = await setup();
  await act(async () => { void result.current.press(); });
  await unmount();
  await act(async () => { opened(); });
  expect(calls).toEqual(['start', 'open', 'cancel']);
});

it('goes on hands-free after Android asked for the microphone', async () => {
  let emit: (state: 'active' | 'background') => void = () => {};
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    emit = listener as typeof emit;
    return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
  });
  let answer: (ok: boolean) => void = () => {};
  jest.spyOn(WaStickerBridge, 'requestMicPermission').mockImplementation(() => new Promise((done) => { answer = done; }));
  const { result } = await setup();
  await act(async () => { void result.current.press(); });
  await act(async () => { emit('background'); });
  await act(async () => { result.current.release(); });
  await act(async () => { emit('active'); answer(true); });
  expect(calls).toEqual(['start']);
  expect(result.current.phase).toBe('locked');
});

it('says so and stops when the microphone is taken', async () => {
  const { result } = await setup();
  await act(async () => { void result.current.press(); });
  await act(async () => { refuse(); });
  expect(result.current.phase).toBe('idle');
  expect(onProblem).toHaveBeenCalledTimes(1);
});
