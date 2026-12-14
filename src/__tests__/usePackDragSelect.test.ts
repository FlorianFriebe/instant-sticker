/** Exercises pack selection with viewport events and measured scroll content. */
import { expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { usePackDragSelect } from '../components/PacksTab/usePackDragSelect';

jest.mock('react-native-gesture-handler', () => ({ usePanGesture: (config: unknown) => config }));
jest.mock('../motion', () => ({ haptic: jest.fn() }));

function layout(y: number, height: number, x = 0, width = 300) {
  return { nativeEvent: { layout: { x, y, width, height } } } as LayoutChangeEvent;
}

async function setup() {
  const change = jest.fn();
  const hook = await renderHook((active: boolean) => usePackDragSelect({
    active,
    ids: ['a', 'b', 'c'],
    selected: [],
    onChange: change,
    listRef: { current: null },
  }), { initialProps: true });
  const drag = hook.result.current;
  drag.onListLayout(layout(0, 120));
  drag.onCardLayout('a', layout(60, 100));
  drag.onCardLayout('b', layout(170, 100));
  drag.onCardLayout('c', layout(280, 100));
  drag.onScroll({ nativeEvent: { contentOffset: { y: 160 } } } as NativeSyntheticEvent<NativeScrollEvent>);
  const gesture = drag.gesture as unknown as {
    onActivate(point: { x: number; y: number }): void;
    onUpdate(point: { x: number; y: number }): void;
    onFinalize(): void;
  };
  return { ...hook, drag, gesture, change };
}

it('selects the second pack after scrolling and ignores cards outside the viewport', async () => {
  const { gesture, change } = await setup();
  await act(() => gesture.onActivate({ x: 50, y: 50 }));
  expect(change).toHaveBeenLastCalledWith(['b']);
  await act(() => gesture.onUpdate({ x: 50, y: 135 }));
  expect(change).toHaveBeenCalledTimes(1);
});

it('ends selection dragging on tab change', async () => {
  const { gesture, rerender, result } = await setup();
  await act(() => gesture.onActivate({ x: 50, y: 50 }));
  await rerender(false);
  expect(result.current.dragging).toBe(false);
});

it('ignores actions, gaps, an empty cell and the footer in a scrolled grid', async () => {
  const { drag, gesture, change } = await setup();
  drag.onListLayout(layout(0, 400));
  drag.onCardLayout('a', layout(170, 100, 10, 130));
  drag.onCardLayout('b', layout(170, 100, 160, 130));
  drag.onCardLayout('c', layout(280, 100, 10, 130));
  await act(() => {
    drag.onActionPressIn();
    gesture.onActivate({ x: 270, y: 50 });
    drag.onTouchCapture();
    gesture.onActivate({ x: 150, y: 50 });
    gesture.onActivate({ x: 200, y: 150 });
    gesture.onActivate({ x: 50, y: 250 });
  });
  expect(change).not.toHaveBeenCalled();
  await act(() => gesture.onActivate({ x: 200, y: 50 }));
  expect(change).toHaveBeenLastCalledWith(['b']);
  await act(() => gesture.onUpdate({ x: 50, y: 150 }));
  expect(change).toHaveBeenLastCalledWith(['b', 'c']);
  await act(() => drag.onListLayout(layout(0, 400, 0, 500)));
  await act(() => gesture.onUpdate({ x: 50, y: 50 }));
  expect(change).toHaveBeenCalledTimes(2);
});
