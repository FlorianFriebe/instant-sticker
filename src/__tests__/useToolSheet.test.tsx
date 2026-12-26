/** Split screen: the editor tools fold in by themselves, and open again only if the person did not decide otherwise. */
import { expect, it } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { useToolSheet } from '../components/EditorScreen/useToolSheet';

const start = (low: boolean) =>
  renderHook((p: { low: boolean }) => useToolSheet(p.low), { initialProps: { low } });

it('starts folded in a low window and opens with a tap', async () => {
  const { result } = await start(true);
  expect(result.current.collapsed).toBe(true);
  await act(() => result.current.expand());
  expect(result.current.collapsed).toBe(false);
});

it('folds when the window gets low and comes back with the room', async () => {
  const { result, rerender } = await start(false);
  await rerender({ low: true });
  expect(result.current.collapsed).toBe(true);
  await rerender({ low: false });
  expect(result.current.collapsed).toBe(false);
});

it('leaves a sheet alone that the person folded', async () => {
  const { result, rerender } = await start(false);
  await act(() => result.current.toggle());
  await rerender({ low: true });
  await rerender({ low: false });
  expect(result.current.collapsed).toBe(true);
});
