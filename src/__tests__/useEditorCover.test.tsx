/** The pages under the editor: they stay mounted, hide while it is open and show again before it leaves. */
import { expect, it } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { useEditorCover } from '../app/useEditorCover';

async function setup(id: string | null, ready = true) {
  return renderHook((p: { id: string | null; ready: boolean }) => useEditorCover(p.id, p.ready), {
    initialProps: { id, ready },
  });
}

it('keeps the pages behind the editor and draws them only while it moves', async () => {
  const { result, rerender } = await setup(null);
  expect(result.current).toMatchObject({ mounted: true, visible: true });
  await rerender({ id: 'a', ready: true });
  expect(result.current).toMatchObject({ mounted: true, visible: true, opensOverApp: true });
  await act(() => result.current.onEntered());
  expect(result.current).toMatchObject({ mounted: true, visible: false });
  await act(() => result.current.onLeaving());
  expect(result.current).toMatchObject({ mounted: true, visible: true, leaving: true });
  // The way in reports late: the pages stay.
  await act(() => result.current.onEntered());
  expect(result.current.visible).toBe(true);
  await rerender({ id: null, ready: true });
  expect(result.current).toMatchObject({ mounted: true, visible: true, leaving: false });
});

it('a shared picture at cold start has no pages behind it until it is left', async () => {
  const { result } = await setup('a');
  expect(result.current).toMatchObject({ mounted: false, visible: false, opensOverApp: false });
  await act(() => result.current.onLeaving());
  expect(result.current).toMatchObject({ mounted: true, visible: true });
});

it('another picture replaces the open one in place', async () => {
  const { result, rerender } = await setup(null);
  await rerender({ id: 'a', ready: true });
  await act(() => result.current.onEntered());
  await rerender({ id: 'b', ready: true });
  expect(result.current).toMatchObject({ visible: false, opensOverApp: false });
});

it('shows no pages during the intro, and hides them again when leaving failed', async () => {
  const { result, rerender } = await setup(null, false);
  expect(result.current.mounted).toBe(false);
  await rerender({ id: null, ready: true });
  await rerender({ id: 'a', ready: true });
  await act(() => result.current.onLeaving());
  await act(() => result.current.onStayed());
  expect(result.current).toMatchObject({ visible: false, leaving: false });
});
