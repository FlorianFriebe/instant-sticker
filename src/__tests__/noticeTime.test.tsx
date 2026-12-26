/** Two notice times for the whole app, longer when Android asks for it. */
import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { loadNoticeTimes, noticeMs, type NoticeKind, useNoticeTimeout } from '../app/noticeTime';

const recommended = jest.spyOn(AccessibilityInfo, 'getRecommendedTimeoutMillis');

beforeEach(() => { jest.useFakeTimers(); });
afterEach(() => { jest.useRealTimers(); });

it('follows a longer "Zeit zum Reagieren", never gets shorter and survives an error', async () => {
  expect([noticeMs('short'), noticeMs('long')]).toEqual([2500, 4000]);
  recommended.mockImplementation(async () => 10_000);
  await loadNoticeTimes();
  expect([noticeMs('short'), noticeMs('long')]).toEqual([10_000, 10_000]);
  recommended.mockImplementation(async () => { throw new Error('no service'); });
  await loadNoticeTimes();
  expect(noticeMs('long')).toBe(10_000);
  recommended.mockImplementation(async () => 0);
  await loadNoticeTimes();
  expect([noticeMs('short'), noticeMs('long')]).toEqual([2500, 4000]);
});

it('starts over for a new message, not for a new callback', async () => {
  const first = jest.fn();
  const latest = jest.fn();
  const kind: NoticeKind = 'short';
  const { rerender } = await renderHook(
    (p: { shown: string | null; clear: () => void }) => useNoticeTimeout(p.shown, p.clear, kind),
    { initialProps: { shown: 'a', clear: first } as { shown: string | null; clear: () => void } }
  );
  await act(async () => void jest.advanceTimersByTime(2000));
  await rerender({ shown: 'a', clear: latest });
  await act(async () => void jest.advanceTimersByTime(499));
  expect(latest).not.toHaveBeenCalled();
  await rerender({ shown: 'b', clear: latest });
  await act(async () => void jest.advanceTimersByTime(2499));
  expect(latest).not.toHaveBeenCalled();
  await act(async () => void jest.advanceTimersByTime(1));
  expect(latest).toHaveBeenCalledTimes(1);
  expect(first).not.toHaveBeenCalled();
  await rerender({ shown: null, clear: latest });
  await act(async () => void jest.advanceTimersByTime(9000));
  expect(latest).toHaveBeenCalledTimes(1);
});
