/** useAnimationOrder: the exact shown order reaches the slideshow builder; failures keep the selection. */
import { describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { useAnimationOrder } from '../components/CreateTab/useAnimationOrder';
import type { GalleryMediaItem } from '../types';

const item = (id: string, kind: GalleryMediaItem['kind'] = 'static'): GalleryMediaItem => ({
  id,
  uri: `uri:${id}`,
  kind,
  width: 1,
  height: 1,
  durationMs: 0,
  dateAddedSec: 0,
  isFavorite: false,
  mimeType: '',
  displayName: id,
});

async function setup(items: GalleryMediaItem[], make = jest.fn(async (_u: string[]) => true), busy = false) {
  const setOrder = jest.fn();
  const onDone = jest.fn();
  const hook = await renderHook(() => useAnimationOrder({ items, setOrder, make, busy, onDone }));
  return { hook, setOrder, make, onDone };
}

describe('useAnimationOrder', () => {
  it('opens only for 2–10 photos and passes URIs in the shown order, then ends the selection', async () => {
    const { hook, make, onDone } = await setup([item('c'), item('a'), item('b')]);
    await act(async () => hook.result.current.show());
    expect(hook.result.current.open).toBe(true);
    await act(async () => hook.result.current.confirm());
    expect(make).toHaveBeenCalledWith(['uri:c', 'uri:a', 'uri:b']);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(hook.result.current.open).toBe(false);
  });

  it('does not open for one photo or mixed media', async () => {
    const one = await setup([item('a')]);
    await act(async () => one.hook.result.current.show());
    expect(one.hook.result.current.open).toBe(false);
    const mixed = await setup([item('a'), item('v', 'video')]);
    await act(async () => mixed.hook.result.current.show());
    expect(mixed.hook.result.current.open).toBe(false);
  });

  it('keeps the selection when building fails and ignores taps while busy', async () => {
    const failing = await setup([item('a'), item('b')], jest.fn(async (_u: string[]) => false));
    await act(async () => failing.hook.result.current.show());
    await act(async () => failing.hook.result.current.confirm());
    expect(failing.onDone).not.toHaveBeenCalled();
    const busy = await setup([item('a'), item('b')], undefined, true);
    await act(async () => busy.hook.result.current.show());
    expect(busy.hook.result.current.open).toBe(false);
    await act(async () => busy.hook.result.current.confirm());
    expect(busy.make).not.toHaveBeenCalled();
  });

  it('remove hands the selection without that id', async () => {
    const { hook, setOrder } = await setup([item('a'), item('b'), item('c')]);
    hook.result.current.remove('b');
    expect(setOrder).toHaveBeenCalledWith(['a', 'c']);
  });
});
