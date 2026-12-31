/** The endless particle stream of the Sticker-Magnet rests while nobody can see it. */
import { expect, it, jest } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';
import { useMagnetAttract } from '../components/CreateTab/useMagnetAttract';

const mockRepeat = jest.fn();
const mockCancel = jest.fn();

jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual<Record<string, unknown>>('react-native-reanimated/mock'),
  withRepeat: () => mockRepeat(),
  cancelAnimation: () => mockCancel(),
}));

it('stops under the open editor and starts again when the page is back', async () => {
  const { rerender } = await renderHook((unseen: boolean) => useMagnetAttract(true, 10, unseen), {
    initialProps: false,
  });
  expect(mockRepeat).toHaveBeenCalledTimes(1);
  mockCancel.mockClear();
  await rerender(true);
  expect(mockCancel).toHaveBeenCalled();
  expect(mockRepeat).toHaveBeenCalledTimes(1);
  await rerender(false);
  expect(mockRepeat).toHaveBeenCalledTimes(2);
});
