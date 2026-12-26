/** Motion tests for QuickTiles (D11: vibration micro-shake, Drive sync spin & settle) and CaptureInbox (D12: swipe-to-dismiss). */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';
import { setHapticsEnabled } from '../../motion/haptics';
import { TabPager } from '../../motion/TabPager';
import { WaStickerBridge } from '../../native/waSticker';
import { Motion } from '../../theme';
import { ThemeProvider } from '../../ThemeContext';
import type { LoadedMedia } from '../../types';
import { CaptureInbox } from '../../components/CreateTab/CaptureInbox';
import { QuickTiles } from '../../components/Settings/QuickTiles';

type PanConfig = {
  block?: unknown;
  activeOffsetX?: [number, number];
  failOffsetY?: [number, number];
  onActivate?: (e: { translationX: number }) => void;
  onUpdate?: (e: { translationX: number }) => void;
  onDeactivate?: (e: { translationX?: number; velocityX: number; canceled: boolean }) => void;
};

let mockReduceMotion = false;
let deferTimingCallbacks = false;
const deferredCallbacks: ((finished: boolean) => void)[] = [];
const panConfigs: PanConfig[] = [];

const mockWithTiming = jest.fn(
  (toValue: number, _config?: unknown, callback?: (finished: boolean) => void) => {
    if (callback) {
      if (deferTimingCallbacks) deferredCallbacks.push(callback);
      else callback(true);
    }
    return toValue;
  },
);
const mockWithRepeat = jest.fn((animation: unknown) => animation);
const mockWithSequence = jest.fn((...animations: number[]) => animations[animations.length - 1] ?? 0);
const mockCancelAnimation = jest.fn();

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual<Record<string, unknown>>('react-native-reanimated/mock');
  return {
    ...actual,
    useReducedMotion: () => mockReduceMotion,
    withTiming: (...args: [number, unknown?, ((finished: boolean) => void)?]) => mockWithTiming(...args),
    withRepeat: (animation: unknown, numberOfReps?: number, reverse?: boolean) => {
      void numberOfReps;
      void reverse;
      return mockWithRepeat(animation);
    },
    withSequence: (...animations: number[]) => mockWithSequence(...animations),
    cancelAnimation: (sv: unknown) => mockCancelAnimation(sv),
  };
});

jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: (config: PanConfig) => {
    panConfigs.push(config);
    return config;
  },
  GestureDetector: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../../icons', () => {
  const actual = jest.requireActual<Record<string, unknown>>('../../icons');
  const { View: MockView } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    ...actual,
    ArrowsClockwise: () => <MockView testID="icon-arrows-clockwise" />,
    CloudCheck: () => <MockView testID="icon-cloud-check" />,
  };
});

const ITEM_A: LoadedMedia = {
  uri: 'file:///a.png',
  kind: 'static',
  mimeType: 'image/png',
  width: 512,
  height: 512,
  durationMs: 0,
};

const ITEM_B: LoadedMedia = {
  uri: 'file:///b.gif',
  kind: 'gif',
  mimeType: 'image/gif',
  width: 512,
  height: 512,
  durationMs: 1200,
};

function renderTiles(overrides: Partial<React.ComponentProps<typeof QuickTiles>> = {}) {
  return (
    <ThemeProvider>
      <QuickTiles
        magnetOn={false}
        onToggleMagnet={jest.fn()}
        syncOn={false}
        syncBusy={false}
        onSync={jest.fn()}
        start={0}
        count={4}
        height={72}
        {...overrides}
      />
    </ThemeProvider>
  );
}

beforeEach(() => {
  mockReduceMotion = false;
  deferTimingCallbacks = false;
  deferredCallbacks.length = 0;
  panConfigs.length = 0;
  mockWithTiming.mockClear();
  mockWithRepeat.mockClear();
  mockWithSequence.mockClear();
  mockCancelAnimation.mockClear();
  setHapticsEnabled(true);
});

describe('QuickTiles (D11)', () => {
  it('does not shake on initial mount when vibration is already enabled', async () => {
    const spy = jest.spyOn(WaStickerBridge, 'isHapticsEnabled').mockResolvedValue(true);
    try {
      await render(renderTiles());
      expect(screen.getByLabelText('Vibration an')).toBeTruthy();
      expect(mockWithSequence).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it('shakes inner content only on post-mount false -> true transition and skips under reduced motion', async () => {
    setHapticsEnabled(false);
    const spy = jest.spyOn(WaStickerBridge, 'isHapticsEnabled').mockResolvedValue(false);
    try {
      await render(renderTiles());
      expect(mockWithSequence).not.toHaveBeenCalled();

      mockWithTiming.mockClear();
      mockCancelAnimation.mockClear();
      await fireEvent.press(screen.getByLabelText('Vibration aus'));

      expect(screen.getByLabelText('Vibration an')).toBeTruthy();
      expect(mockCancelAnimation).toHaveBeenCalled();
      expect(mockWithSequence).toHaveBeenCalledTimes(1);
      expect(mockWithTiming).toHaveBeenCalledWith(-Motion.tileShakeDp, { duration: Motion.tileShakeStepMs });
      expect(mockWithTiming).toHaveBeenCalledWith(Motion.tileShakeDp, { duration: Motion.tileShakeStepMs });
      expect(mockWithTiming).toHaveBeenCalledWith(-2, { duration: Motion.tileShakeStepMs });
      expect(mockWithTiming).toHaveBeenCalledWith(2, { duration: Motion.tileShakeStepMs });
      expect(mockWithTiming).toHaveBeenCalledWith(0, { duration: Motion.tileShakeStepMs });

      // Shake transform must live inside PressableScale, never on PressableScale's own style.
      const pressable = screen.getByRole('switch', { name: 'Vibration an' });
      const pressableStyle = StyleSheet.flatten(pressable.props.style);
      expect(pressableStyle?.transform).toEqual([{ scale: 1 }]);

      // Reduced motion disables shake on false -> true transition.
      mockReduceMotion = true;
      mockWithSequence.mockClear();
      await fireEvent.press(screen.getByLabelText('Vibration an'));
      await fireEvent.press(screen.getByLabelText('Vibration aus'));
      expect(mockWithSequence).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it('shows CloudCheck when idle, spins ArrowsClockwise when busy, and settles forward to 360° on finish', async () => {
    const { rerender } = await render(renderTiles({ syncBusy: false }));
    expect(screen.getByTestId('icon-cloud-check')).toBeTruthy();
    expect(screen.queryByTestId('icon-arrows-clockwise')).toBeNull();
    expect(mockWithRepeat).not.toHaveBeenCalled();

    mockWithTiming.mockClear();
    await rerender(renderTiles({ syncBusy: true }));
    expect(screen.getByTestId('icon-arrows-clockwise')).toBeTruthy();
    expect(mockWithRepeat).toHaveBeenCalledTimes(1);
    expect(mockWithTiming).toHaveBeenCalledWith(
      360,
      expect.objectContaining({ duration: Motion.syncSpinMs }),
    );

    // Defer callback on settle so we can verify forward settle to 360° and reset to 0°.
    deferTimingCallbacks = true;
    mockWithTiming.mockClear();
    await rerender(renderTiles({ syncBusy: false }));
    expect(screen.getByTestId('icon-cloud-check')).toBeTruthy();
    expect(mockWithTiming).toHaveBeenCalledWith(
      360,
      expect.objectContaining({ duration: Motion.quickGlideMs }),
      expect.any(Function),
    );
    expect(deferredCallbacks.length).toBeGreaterThan(0);
    await act(() => {
      for (const cb of deferredCallbacks) cb(true);
    });
  });

  it('disables Sync spin and forward settle under reduced motion', async () => {
    mockReduceMotion = true;
    const { rerender } = await render(renderTiles({ syncBusy: false }));
    mockWithRepeat.mockClear();
    mockWithTiming.mockClear();

    await rerender(renderTiles({ syncBusy: true }));
    expect(screen.getByTestId('icon-arrows-clockwise')).toBeTruthy();
    expect(mockWithRepeat).not.toHaveBeenCalled();

    await rerender(renderTiles({ syncBusy: false }));
    expect(screen.getByTestId('icon-cloud-check')).toBeTruthy();
    expect(screen.queryByTestId('icon-arrows-clockwise')).toBeNull();
    expect(mockWithTiming).not.toHaveBeenCalledWith(360, expect.anything(), expect.any(Function));
  });
});

describe('CaptureInbox (D12)', () => {
  it('blocks TabPager on inbox swipe, fires threshold haptic once, and removes on commit', async () => {
    const hapticSpy = jest.spyOn(WaStickerBridge, 'haptic').mockImplementation(() => {});
    const onRemoveItem = jest.fn((_uri: string) => true);
    const onSelectMedia = jest.fn();
    try {
      await render(
        <ThemeProvider>
          <TabPager
            keys={['create']}
            active="create"
            onSelect={jest.fn()}
            renderPage={() => (
              <CaptureInbox
                items={[ITEM_A, ITEM_B]}
                onSelectMedia={onSelectMedia}
                onRemoveItem={onRemoveItem}
                onClear={jest.fn()}
              />
            )}
          />
        </ThemeProvider>,
      );

      expect(panConfigs.length).toBeGreaterThanOrEqual(3);
      const pagerPan = panConfigs[0]!;
      const tileAPan = panConfigs[1]!;

      expect(tileAPan.block).toBe(pagerPan);
      expect(tileAPan.activeOffsetX).toEqual([-Motion.swipeActivate, Motion.swipeActivate]);
      expect(tileAPan.failOffsetY).toEqual([-Motion.swipeActivate, Motion.swipeActivate]);

      await act(() => {
        tileAPan.onActivate?.({ translationX: 12 });
        tileAPan.onUpdate?.({ translationX: 30 });
      });
      expect(hapticSpy).not.toHaveBeenCalled();

      // Cross threshold (min 44dp), then continue dragging: haptic fires once.
      await act(() => {
        tileAPan.onUpdate?.({ translationX: 70 });
        tileAPan.onUpdate?.({ translationX: 90 });
      });
      expect(hapticSpy).toHaveBeenCalledTimes(1);
      expect(hapticSpy).toHaveBeenCalledWith('threshold');

      // Release past threshold -> slides out and calls onRemoveItem once.
      await act(() => {
        tileAPan.onDeactivate?.({ translationX: 90, velocityX: 0, canceled: false });
      });
      expect(onRemoveItem).toHaveBeenCalledTimes(1);
      expect(onRemoveItem).toHaveBeenCalledWith('file:///a.png');
    } finally {
      hapticSpy.mockRestore();
    }
  });

  it('glides back to 0 without removing when canceled or released short', async () => {
    const onRemoveItem = jest.fn((_uri: string) => true);
    await render(
      <ThemeProvider>
        <CaptureInbox
          items={[ITEM_A]}
          onSelectMedia={jest.fn()}
          onRemoveItem={onRemoveItem}
          onClear={jest.fn()}
        />
      </ThemeProvider>,
    );

    const tilePan = panConfigs[0]!;
    mockWithTiming.mockClear();

    await act(() => {
      tilePan.onActivate?.({ translationX: -12 });
      tilePan.onUpdate?.({ translationX: -80 });
      tilePan.onDeactivate?.({ translationX: -80, velocityX: -900, canceled: true });
    });
    expect(onRemoveItem).not.toHaveBeenCalled();
    expect(mockWithTiming).toHaveBeenCalledWith(0, expect.objectContaining({ duration: Motion.quickGlideMs }), undefined);

    mockWithTiming.mockClear();
    await act(() => {
      tilePan.onActivate?.({ translationX: 12 });
      tilePan.onUpdate?.({ translationX: 25 });
      tilePan.onDeactivate?.({ translationX: 25, velocityX: 50, canceled: false });
    });
    expect(onRemoveItem).not.toHaveBeenCalled();
    expect(mockWithTiming).toHaveBeenCalledWith(0, expect.objectContaining({ duration: Motion.quickGlideMs }), undefined);
  });

  it('commits without sliding travel and disables layout animations under reduced motion', async () => {
    mockReduceMotion = true;
    const onRemoveItem = jest.fn((_uri: string) => true);
    await render(
      <ThemeProvider>
        <CaptureInbox
          items={[ITEM_A]}
          onSelectMedia={jest.fn()}
          onRemoveItem={onRemoveItem}
          onClear={jest.fn()}
        />
      </ThemeProvider>,
    );

    const tilePan = panConfigs[0]!;
    mockWithTiming.mockClear();

    await act(() => {
      tilePan.onActivate?.({ translationX: 12 });
      tilePan.onUpdate?.({ translationX: 90 });
      tilePan.onDeactivate?.({ translationX: 90, velocityX: 0, canceled: false });
    });

    expect(onRemoveItem).toHaveBeenCalledTimes(1);
    expect(onRemoveItem).toHaveBeenCalledWith('file:///a.png');
    expect(mockWithTiming).not.toHaveBeenCalled();
  });
});
