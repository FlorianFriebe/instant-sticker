/** Tab swipes start at the actual visible page, not at an accumulated activation offset. */
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { SharedValue } from 'react-native-reanimated';
import { TabPager } from '../../motion/TabPager';

type Pan = {
  onActivate(e: { translationX: number }): void;
  onUpdate(e: { translationX: number }): void;
  onDeactivate(e: { translationX: number; velocityX: number; canceled: boolean }): void;
};

let mockPan: Pan;

jest.mock('react-native-reanimated', () => jest.requireActual<object>('react-native-reanimated/mock'));
jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: (config: Pan) => { mockPan = config; return config; },
  GestureDetector: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../../motion/haptics', () => ({ haptic: jest.fn() }));

it('tracks only movement after taking over the visible page and returns to selected tab on cancellation', async () => {
  let position: SharedValue<number> | undefined;
  const select = jest.fn();
  await render(
    <TabPager keys={['create', 'packs']} active="create" onSelect={select}
      renderBackdrop={(p) => { position = p; return null; }}
      renderPage={() => null} />,
  );
  const frame = screen.root;
  if (!frame || !position) throw new Error('Pager frame missing');
  await fireEvent(frame, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 800 } } });
  const visible = position;
  await act(() => {
    visible.set(0.25);
    mockPan.onActivate({ translationX: -12 });
    mockPan.onUpdate({ translationX: -12 });
  });
  expect(visible.get()).toBeCloseTo(0.25);
  await act(() => mockPan.onUpdate({ translationX: -52 }));
  expect(visible.get()).toBeCloseTo(0.35);
  await act(() => mockPan.onDeactivate({ translationX: -52, velocityX: -1500, canceled: true }));
  expect(select).not.toHaveBeenCalled();
  expect(visible.get()).toBe(0);
});

it('shows only the resting page until the pager width is known (no Packs flash at cold start)', async () => {
  const { View, StyleSheet } = jest.requireActual<typeof import('react-native')>('react-native');
  await render(
    <TabPager keys={['create', 'packs']} active="create" onSelect={jest.fn()}
      renderPage={(key) => <View testID={`page-${key}`} />} />,
  );
  const opacityOf = (id: string) => StyleSheet.flatten(screen.getByTestId(id, { includeHiddenElements: true }).parent?.props.style)?.opacity;
  expect(opacityOf('page-create')).not.toBe(0);
  expect(opacityOf('page-packs')).toBe(0);
});

it('is on the new page at once while the editor covers the pages', async () => {
  let position: SharedValue<number> | undefined;
  const settled = jest.fn();
  const pager = (active: string) => (
    <TabPager covered keys={['create', 'packs']} active={active} onSelect={jest.fn()} onSettled={settled}
      renderBackdrop={(p) => { position = p; return null; }}
      renderPage={() => null} />
  );
  const { rerender } = await render(pager('packs'));
  await rerender(pager('create'));
  expect(position?.get()).toBe(0);
  expect(settled).toHaveBeenCalledWith('create');
});
