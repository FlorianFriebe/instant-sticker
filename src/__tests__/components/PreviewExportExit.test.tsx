/** "Zum Pack" (#427): first the pack page underneath, then the motion, then the editor closes, once. */
import { expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useFlowExit } from '../../components/PreviewExportModal/useFlowExit';

const PLACE = { x: 100, y: 200, width: 86, height: 86 };

it('waits for the place, moves there and reports the landing once', async () => {
  let answer: (rect: typeof PLACE) => void = () => {};
  const reveal = jest.fn(() => new Promise<typeof PLACE>((r) => { answer = r; }));
  const gone = jest.fn();
  const { result } = await renderHook(() => useFlowExit(reveal, gone));
  await act(async () => { void result.current.start(); });
  await act(async () => { void result.current.start(); });
  expect(reveal).toHaveBeenCalledTimes(1);
  expect(result.current.exit).toMatchObject({ active: true, place: null });
  expect(gone).not.toHaveBeenCalled();
  await act(async () => answer(PLACE));
  expect(result.current.exit.place).toEqual(PLACE);
  await waitFor(() => expect(gone).toHaveBeenCalledTimes(1));
});

it('leaves without a flight when the page cannot be shown', async () => {
  const gone = jest.fn();
  const { result } = await renderHook(() => useFlowExit(async () => { throw new Error('no page'); }, gone));
  await act(async () => result.current.start());
  expect(result.current.exit.place).toBeNull();
  await waitFor(() => expect(gone).toHaveBeenCalledTimes(1));
});
