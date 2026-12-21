/** Sticker stack fan-out, magnetic target slot, explicit drop/cancel settle, and reduced motion. */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, render, renderHook, screen } from '@testing-library/react-native';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { MoveTray } from '../../components/PacksTab/MoveTray';
import { PackMoveLayer } from '../../components/PacksTab/PackMoveLayer';
import { useStickerDrag, type StickerDragSettle } from '../../components/PacksTab/useStickerDrag';
import { ThemeProvider } from '../../ThemeContext';
import { LightColors, Motion } from '../../theme';
import type { StickerItemInfo, StickerPackInfo } from '../../types';

let mockReducedMotion = false;
const mockSprings: { to: unknown; config: unknown }[] = [];
const mockTimings: { to: unknown; config: unknown; done?: (finished: boolean) => void }[] = [];
const mockStyleFns: (() => Record<string, unknown>)[] = [];
const mockCancel = jest.fn();

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual<Record<string, unknown>>('react-native-reanimated/mock');
  return {
    ...actual,
    useReducedMotion: () => mockReducedMotion,
    cancelAnimation: (sv: unknown) => { mockCancel(sv); },
    useAnimatedStyle: (fn: () => Record<string, unknown>) => {
      mockStyleFns.push(fn);
      return fn();
    },
    withSpring: (to: unknown, config: unknown, done?: (finished: boolean) => void) => {
      mockSprings.push({ to, config });
      done?.(true);
      return to;
    },
    withTiming: (to: unknown, config: unknown, done?: (finished: boolean) => void) => {
      mockTimings.push({ to, config, done });
      return to;
    },
  };
});

jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: (config: unknown) => config,
  GestureDetector: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../../motion/haptics', () => ({ haptic: jest.fn(), toggleHaptic: jest.fn() }));

const flat = (node: unknown) =>
  StyleSheet.flatten((node as { props: { style?: StyleProp<ViewStyle> } }).props.style) ?? {};

const makePack = (id: string, name: string, count = 2): StickerPackInfo => ({
  identifier: id,
  name,
  animated: false,
  imageDataVersion: '1',
  addedToWhatsApp: true,
  realStickerCount: count,
  totalStickerCount: count,
  stickers: Array.from({ length: count }, (_, i) => ({
    fileName: `${id}_${i}.webp`,
    fileUri: `file:///packs/${id}/${i}.webp`,
    emojis: ['✨'],
    isPlaceholder: false,
    sizeBytes: 12000,
    createdAt: 100 + i,
  })),
});

const baseStickers: StickerItemInfo[] = makePack('p0', 'Source', 3).stickers;

function LiftedHost({ uris, count, settle, onSettleComplete }: {
  uris: string[];
  count: number;
  settle?: StickerDragSettle | null;
  onSettleComplete?: (key: number) => void;
}) {
  const dummy = useSharedValue(0);
  const liftedStyle = { transform: [{ translateX: dummy.get() }] } as unknown as Parameters<typeof PackMoveLayer>[0]['liftedStyle'];
  return (
    <ThemeProvider>
      <PackMoveLayer
        showTray={false} trayStyle={{}} trayBoxStyle={{}} targets={[]} rows={1} onRows={jest.fn()}
        hover={null} onPressSlot={jest.fn()} onTrayLayout={jest.fn()} page={0} onPage={jest.fn()} onClose={jest.fn()}
        liftedUris={uris} liftedCount={count} liftedSize={80} liftedStyle={liftedStyle}
        settle={settle} onSettleComplete={onSettleComplete}
      />
    </ThemeProvider>
  );
}

beforeEach(() => {
  mockReducedMotion = false;
  mockSprings.length = 0;
  mockTimings.length = 0;
  mockStyleFns.length = 0;
  mockCancel.mockClear();
});

describe('PackMoveLayer stack fan-out', () => {
  it('lifts 1 sticker flat without a count badge or fan spring', async () => {
    await render(<LiftedHost uris={['file:///a.webp']} count={1} />);
    const stack = screen.getByTestId('pack-move-lifted');
    expect(stack.children).toHaveLength(1);
    expect(flat(stack.children[0]).transform).toEqual([{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }, { scale: 1 }]);
    expect(mockSprings).toHaveLength(0);
  });

  it('fans 3+ stickers via Motion.snap with +/- stackFanDeg and renders count badge', async () => {
    await render(<LiftedHost uris={['file:///0.webp', 'file:///1.webp', 'file:///2.webp']} count={4} />);
    expect(screen.getByText('4')).toBeTruthy();
    expect(mockSprings).toContainEqual({ to: 1, config: Motion.snap });

    // Last 3 style worklets are back-to-front: depth 2, depth 1, depth 0.
    const cardWorklets = mockStyleFns.slice(-3);
    expect(cardWorklets[2]!().transform).toEqual([{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }, { scale: 1 }]);
    expect(cardWorklets[1]!().transform).toEqual([
      { translateX: -8 }, { translateY: 4 }, { rotate: `-${Motion.stackFanDeg}deg` }, { scale: 0.94 },
    ]);
    expect(cardWorklets[0]!().transform).toEqual([
      { translateX: 8 }, { translateY: 6 }, { rotate: `${Motion.stackFanDeg}deg` }, { scale: 0.9 },
    ]);
  });

  it('keeps 0deg flat stack under reduced motion', async () => {
    mockReducedMotion = true;
    await render(<LiftedHost uris={['file:///0.webp', 'file:///1.webp', 'file:///2.webp']} count={3} />);
    expect(mockSprings).toHaveLength(0);
    const stack = screen.getByTestId('pack-move-lifted');
    expect(flat(stack.children[1]).transform).toEqual([{ translateX: -8 }, { translateY: 4 }, { rotate: '0deg' }, { scale: 0.94 }]);
    expect(flat(stack.children[0]).transform).toEqual([{ translateX: 8 }, { translateY: 6 }, { rotate: '0deg' }, { scale: 0.9 }]);
  });
});

describe('MoveTraySlot magnetic hover target', () => {
  const targets = [
    { pack: makePack('p1', 'Katzen', 5), ok: true },
    { pack: makePack('p2', 'Voll', 30), ok: false },
  ];
  const trayEl = (hover: number | null) => (
    <ThemeProvider>
      <MoveTray targets={targets} rows={1} onRows={jest.fn()} hover={hover} onPressSlot={jest.fn()}
        onLayoutInfo={jest.fn()} page={0} onPage={jest.fn()} onClose={jest.fn()} />
    </ThemeProvider>
  );

  it('scales inner box to stackTargetScale with accent border on valid hover and springs back on leave', async () => {
    const view = await render(trayEl(null));
    mockSprings.length = 0;
    mockStyleFns.length = 0;

    await view.rerender(trayEl(1));
    expect(mockSprings).toContainEqual({ to: Motion.stackTargetScale, config: Motion.snap });

    const btn = screen.getByRole('button', { name: 'In „Katzen“ verschieben' });
    const innerAnimated = (btn.children[0] as { children: unknown[] });
    expect(flat(innerAnimated.children[0]).borderColor).toBe(LightColors.accent);
    expect(mockStyleFns.some((fn) => JSON.stringify(fn().transform) === JSON.stringify([{ scale: Motion.stackTargetScale }]))).toBe(true);

    mockSprings.length = 0;
    mockStyleFns.length = 0;
    await view.rerender(trayEl(null));
    expect(mockSprings).toContainEqual({ to: 1, config: Motion.snap });
    expect(flat(innerAnimated.children[0]).borderColor).toBe('transparent');
    expect(mockStyleFns.some((fn) => JSON.stringify(fn().transform) === JSON.stringify([{ scale: Motion.stackTargetScale }]))).toBe(false);
  });

  it('does not scale disabled targets when hovered', async () => {
    await render(trayEl(2));
    const btn = screen.getByRole('button', { name: 'In „Voll“ verschieben' });
    const innerAnimated = (btn.children[0] as { children: unknown[] });
    expect(flat(innerAnimated.children[0]).borderColor).toBe('transparent');
    expect(mockSprings.some((s) => s.to === Motion.stackTargetScale)).toBe(false);
  });

  it('keeps scale at 1 with crisp accent border under reduced motion', async () => {
    mockReducedMotion = true;
    await render(trayEl(1));
    const btn = screen.getByRole('button', { name: 'In „Katzen“ verschieben' });
    const innerAnimated = (btn.children[0] as { children: unknown[] });
    expect(flat(btn.children[0]).transform).toEqual([{ scale: 1 }]);
    expect(flat(innerAnimated.children[0]).borderColor).toBe(LightColors.accent);
    expect(mockSprings.some((s) => s.to === Motion.stackTargetScale)).toBe(false);
  });
});

describe('Explicit settle wiring (useStickerDrag + PackMoveLayer)', () => {
  type Pan = {
    onActivate(e: { x: number; y: number; absoluteX: number; absoluteY: number }): void;
    onUpdate(e: { absoluteX: number; absoluteY: number }): void;
    onFinalize(e: { canceled: boolean }): void;
  };
  const dragArgs = (onDrop: jest.Mock, onReorder: jest.Mock<(order: string[]) => Promise<void>>) => ({
    enabled: true, columns: 2, tile: 80, gap: 0, leading: 0, selected: [],
    stickers: baseStickers, onLift: jest.fn(), onDrop, onReorder, trayOn: true, pages: 1,
  });
  const trayLayout = { left: 0, top: 200, pageWidth: 160, cellWidth: 80, cellHeight: 80, cols: 2, rows: 1, scrollX: 0 };

  it('emits cancel settle back to liftOrigin even when canceled over a hovered slot', async () => {
    const onDrop = jest.fn();
    const { result } = await renderHook(() => useStickerDrag(dragArgs(onDrop, jest.fn(async () => {}))));
    result.current.onTrayLayout(trayLayout);
    const g = result.current.gesture as unknown as Pan;

    await act(() => g.onActivate({ x: 40, y: 40, absoluteX: 40, absoluteY: 40 }));
    await act(() => g.onUpdate({ absoluteX: 120, absoluteY: 240 }));
    expect(result.current.hover).toBe(1);

    await act(() => g.onFinalize({ canceled: true }));
    expect(result.current.drag).toBeNull();
    expect(result.current.hover).toBeNull();
    expect(onDrop).not.toHaveBeenCalled();
    expect(result.current.settle).toMatchObject({ kind: 'cancel', fromX: 80, fromY: 200, toX: 0, toY: 0 });

    const onDone = jest.fn();
    await render(<LiftedHost uris={[]} count={0} settle={result.current.settle} onSettleComplete={onDone} />);
    const quick = mockTimings.find((t) => t.to === 0 && typeof t.done === 'function');
    expect((quick!.config as { duration: number }).duration).toBe(Motion.quickGlideMs);

    await act(() => quick!.done?.(true));
    await act(() => Promise.resolve());
    expect(onDone).toHaveBeenCalledWith(result.current.settle!.key);
  });

  it('emits drop settle targeting hovered slot over stackSettleMs and cancels immediately on re-grab', async () => {
    const onDrop = jest.fn();
    const { result } = await renderHook(() => useStickerDrag(dragArgs(onDrop, jest.fn(async () => {}))));
    result.current.onTrayLayout(trayLayout);
    const g = result.current.gesture as unknown as Pan;

    await act(() => g.onActivate({ x: 40, y: 40, absoluteX: 40, absoluteY: 40 }));
    await act(() => g.onUpdate({ absoluteX: 110, absoluteY: 230 }));
    await act(() => g.onFinalize({ canceled: false }));

    expect(onDrop).toHaveBeenCalledWith(1, ['p0_0.webp']);
    expect(result.current.settle).toMatchObject({ kind: 'drop', fromX: 70, fromY: 190, toX: 80, toY: 200 });

    const onDone = jest.fn();
    const view = await render(<LiftedHost uris={[]} count={0} settle={result.current.settle} onSettleComplete={onDone} />);
    const fadeTiming = mockTimings.find(
      (t) => t.to === 0 && (t.config as { duration?: number })?.duration === Motion.stackSettleMs && t.done
    );
    expect(fadeTiming).toBeDefined();

    mockCancel.mockClear();
    await view.rerender(
      <LiftedHost uris={['file:///new.webp']} count={1} settle={result.current.settle} onSettleComplete={onDone} />
    );
    expect(mockCancel).toHaveBeenCalled();
    await act(() => fadeTiming!.done?.(true));
    await act(() => Promise.resolve());
    expect(onDone).not.toHaveBeenCalled();
  });

  it('emits reorder settle targeting the new grid place', async () => {
    const onReorder = jest.fn<(order: string[]) => Promise<void>>(async () => {});
    const { result } = await renderHook(() => useStickerDrag(dragArgs(jest.fn(), onReorder)));
    const g = result.current.gesture as unknown as Pan;
    await act(() => g.onActivate({ x: 40, y: 40, absoluteX: 40, absoluteY: 40 }));
    await act(() => g.onUpdate({ absoluteX: 120, absoluteY: 40 }));
    await act(() => g.onFinalize({ canceled: false }));
    expect(onReorder).toHaveBeenCalledWith(['p0_1.webp', 'p0_0.webp', 'p0_2.webp']);
    expect(result.current.settle).toMatchObject({ kind: 'reorder', fromX: 80, fromY: 0, toX: 80, toY: 0 });
  });

  it('clears settle immediately without flight under reduced motion', async () => {
    mockReducedMotion = true;
    const onDone = jest.fn();
    const settle: StickerDragSettle = {
      kind: 'cancel', uris: ['file:///0.webp'], count: 1, fromX: 80, fromY: 200, toX: 0, toY: 0, key: 9,
    };
    await render(<LiftedHost uris={[]} count={0} settle={settle} onSettleComplete={onDone} />);
    expect(mockTimings).toHaveLength(0);
    expect(onDone).toHaveBeenCalledWith(9);
    expect(screen.queryByTestId('pack-move-settle')).toBeNull();
  });
});
