/** Verifies canceled indicator gestures never commit a different tab. */
import { expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import type { LayoutChangeEvent } from 'react-native';
import { useDragToSelect } from '../motion/useDragToSelect';
import { useSlidingIndicator } from '../motion/useSlidingIndicator';

jest.mock('react-native-reanimated', () => jest.requireActual<object>('react-native-reanimated/mock'));
jest.mock('react-native-gesture-handler', () => ({ usePanGesture: (config: unknown) => config }));
jest.mock('../motion/haptics', () => ({ haptic: jest.fn() }));

const KEYS = ['create', 'packs'] as const;
const layout = (x: number) => ({ nativeEvent: { layout: { x, y: 0, width: 100, height: 48 } } }) as LayoutChangeEvent;

async function setup() {
  const select = jest.fn();
  const { result } = await renderHook(() => {
    const indicator = useSlidingIndicator(KEYS, 'create');
    const gesture = useDragToSelect({ indicator, keys: KEYS, activeKey: 'create', onSelect: select });
    return { indicator, gesture };
  });
  const { indicator } = result.current;
  await act(() => {
    indicator.onItemLayout('create')(layout(0));
    indicator.onItemLayout('packs')(layout(100));
  });
  const gesture = result.current.gesture as unknown as {
    onActivate(event: { translationX: number }): void;
    onUpdate(event: { translationX: number }): void;
    onDeactivate(event: { velocityX: number; canceled: boolean }): void;
  };
  return { gesture, indicator, select };
}

it('restores the selected tab after a canceled drag, even if it crossed the next tab', async () => {
  const { gesture, indicator, select } = await setup();
  await act(() => {
    gesture.onActivate({ translationX: 12 });
    gesture.onUpdate({ translationX: 112 });
    gesture.onDeactivate({ velocityX: 1400, canceled: true });
  });
  expect(select).not.toHaveBeenCalled();
  expect(indicator.left.get()).toBe(0);
});

it('commits exactly once after a completed drag', async () => {
  const { gesture, select } = await setup();
  await act(() => {
    gesture.onActivate({ translationX: 12 });
    gesture.onUpdate({ translationX: 112 });
    gesture.onDeactivate({ velocityX: 0, canceled: false });
  });
  expect(select).toHaveBeenCalledTimes(1);
  expect(select).toHaveBeenCalledWith('packs');
});

it('does not jump when it first takes over an already visible indicator', async () => {
  const { gesture, indicator } = await setup();
  indicator.left.set(25);
  indicator.right.set(125);
  await act(() => {
    gesture.onActivate({ translationX: 12 });
    gesture.onUpdate({ translationX: 12 });
  });
  expect(indicator.left.get()).toBe(25);
  expect(indicator.right.get()).toBe(125);
});
