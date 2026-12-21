/** Verifies PreviewStage 3D tilt, diagonal gloss reflection, loading reset, reduced motion and themes. */
import React from 'react';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { PreviewStage } from '../../components/PreviewExportModal/PreviewStage';
import { ThemeProvider } from '../../ThemeContext';
import { WaStickerBridge } from '../../native/waSticker';
import { DarkColors, LightColors, Motion, Space } from '../../theme';

type PanConfig = {
  enabled?: boolean;
  activeOffsetX?: [number, number];
  activeOffsetY?: [number, number];
  onActivate?: () => void;
  onUpdate?: (e: { translationX: number; translationY: number }) => void;
  onDeactivate?: () => void;
  onFinalize?: () => void;
};

let mockPan: PanConfig;
let mockReduceMotion = false;
const styleUpdaters: (() => Record<string, unknown>)[] = [];
const mockCancelAnimation = jest.fn();
const mockWithSpring = jest.fn((to: number, _config: unknown) => to);
const mockWithTiming = jest.fn((to: number, _config: unknown) => to);

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual<Record<string, unknown>>('react-native-reanimated/mock');
  return {
    ...actual,
    useReducedMotion: () => mockReduceMotion,
    cancelAnimation: (sv: unknown) => mockCancelAnimation(sv),
    withSpring: (to: number, config: unknown) => {
      mockWithSpring(to, config);
      return to;
    },
    withTiming: (to: number, config: unknown) => {
      mockWithTiming(to, config);
      return to;
    },
    useAnimatedStyle: (updater: () => Record<string, unknown>) => {
      styleUpdaters.push(updater);
      return updater();
    },
  };
});

jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: (config: PanConfig) => {
    mockPan = config;
    return config;
  },
  GestureDetector: ({ children }: { children: React.ReactNode }) => children,
}));

const STATIC_FRAMES = ['file:///sticker.webp'];
const ANIM_FRAMES = ['file:///f1.webp', 'file:///f2.webp'];
const WRAP_WIDTH = 300;
const WRAP_HEIGHT = 400;
const EXPECTED_STAGE = WRAP_WIDTH - 2 * Space.lg;

async function renderStage(
  props: Partial<React.ComponentProps<typeof PreviewStage>> = {},
  mode: 'light' | 'dark' = 'light'
) {
  const modeSpy = jest.spyOn(WaStickerBridge, 'getAppearanceMode').mockResolvedValue(mode);
  styleUpdaters.length = 0;
  const ui = (override: Partial<React.ComponentProps<typeof PreviewStage>> = {}) => (
    <ThemeProvider initialMode={mode}>
      <PreviewStage
        frames={STATIC_FRAMES}
        activeFrameIdx={0}
        loading={false}
        isAnimated={false}
        {...props}
        {...override}
      />
    </ThemeProvider>
  );
  const result = await render(ui());
  if (!screen.root) throw new Error('PreviewStage root missing');
  await fireEvent(screen.root, 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: WRAP_WIDTH, height: WRAP_HEIGHT } },
  });
  modeSpy.mockRestore();
  return {
    rerenderWith: async (override: Partial<React.ComponentProps<typeof PreviewStage>>) => {
      styleUpdaters.length = 0;
      await result.rerender(ui(override));
    },
  };
}

function readStageStyle() {
  const fn = styleUpdaters[styleUpdaters.length - 2];
  if (!fn) throw new Error('Stage style updater missing');
  return fn();
}

function readGlintStyle() {
  const fn = styleUpdaters[styleUpdaters.length - 1];
  if (!fn) throw new Error('Glint style updater missing');
  return fn();
}

describe('PreviewStage 3D tilt and glint', () => {
  beforeEach(() => {
    mockReduceMotion = false;
    styleUpdaters.length = 0;
    mockCancelAnimation.mockClear();
    mockWithSpring.mockClear();
    mockWithTiming.mockClear();
  });

  it('renders static and animated preview badges without mutating frames', async () => {
    const { rerenderWith } = await renderStage({ frames: STATIC_FRAMES, isAnimated: false });
    expect(screen.getByText('Statisch')).toBeOnTheScreen();
    expect(screen.getByText('512×512 WebP · ≤100 KB')).toBeOnTheScreen();

    await rerenderWith({ frames: ANIM_FRAMES, activeFrameIdx: 1, isAnimated: true });
    expect(screen.getByText('▶ Animiert')).toBeOnTheScreen();
    expect(screen.getByText('512×512 WebP · ≤500 KB')).toBeOnTheScreen();
  });

  it('configures RNGH v3 pan gesture and updates 3D tilt and glint on UI thread', async () => {
    await renderStage();
    expect(mockPan.enabled).toBe(true);
    expect(mockPan.activeOffsetX).toEqual([-6, 6]);
    expect(mockPan.activeOffsetY).toEqual([-6, 6]);

    const stage = screen.getByTestId('preview-stage');
    expect(stage).toHaveStyle({ overflow: 'hidden', width: EXPECTED_STAGE, height: EXPECTED_STAGE });

    const glint = screen.getByTestId('preview-glint');
    expect(glint.parent).toHaveProp('pointerEvents', 'none');

    await act(() => {
      mockPan.onActivate?.();
    });
    expect(mockCancelAnimation).toHaveBeenCalledTimes(4);
    expect(mockWithTiming).toHaveBeenCalledWith(1, expect.objectContaining({ duration: Motion.quickGlideMs }));
    expect(readGlintStyle().opacity).toBe(1);

    const half = EXPECTED_STAGE / 2;
    await act(() => {
      mockPan.onUpdate?.({ translationX: half / 2, translationY: -half / 2 });
    });
    expect(readStageStyle()).toEqual({
      transform: [
        { perspective: Motion.previewPerspective },
        { rotateX: `${Motion.previewTiltMaxDeg / 2}deg` },
        { rotateY: `${Motion.previewTiltMaxDeg / 2}deg` },
      ],
    });
    expect(readGlintStyle()).toEqual({
      opacity: 1,
      transform: [{ translateX: 0 }, { rotate: '-35deg' }],
    });

    // Extreme translation clamps tilt to ±previewTiltMaxDeg and glintProgress to ±1.
    await act(() => {
      mockPan.onUpdate?.({ translationX: EXPECTED_STAGE * 4, translationY: EXPECTED_STAGE * 4 });
    });
    expect(readStageStyle()).toEqual({
      transform: [
        { perspective: Motion.previewPerspective },
        { rotateX: `${-Motion.previewTiltMaxDeg}deg` },
        { rotateY: `${Motion.previewTiltMaxDeg}deg` },
      ],
    });
    expect(readGlintStyle()).toEqual({
      opacity: 1,
      transform: [{ translateX: EXPECTED_STAGE * 0.75 }, { rotate: '-35deg' }],
    });

    // Release settles tilt via Motion.previewTiltSettle and fades glint via quickGlide(0).
    mockWithSpring.mockClear();
    mockWithTiming.mockClear();
    await act(() => {
      mockPan.onDeactivate?.();
      mockPan.onFinalize?.();
    });
    expect(mockWithSpring).toHaveBeenCalledTimes(2);
    expect(mockWithSpring).toHaveBeenCalledWith(0, Motion.previewTiltSettle);
    expect(mockWithTiming).toHaveBeenCalledTimes(1);
    expect(mockWithTiming).toHaveBeenCalledWith(0, expect.objectContaining({ duration: Motion.quickGlideMs }));
    expect(readStageStyle()).toEqual({
      transform: [
        { perspective: Motion.previewPerspective },
        { rotateX: '0deg' },
        { rotateY: '0deg' },
      ],
    });
    expect(readGlintStyle().opacity).toBe(0);
  });

  it('settles cleanly if only onFinalize fires after pan', async () => {
    await renderStage();
    await act(() => {
      mockPan.onActivate?.();
      mockPan.onUpdate?.({ translationX: EXPECTED_STAGE / 2, translationY: 0 });
    });
    expect(readStageStyle().transform).toEqual([
      { perspective: Motion.previewPerspective },
      { rotateX: '0deg' },
      { rotateY: `${Motion.previewTiltMaxDeg}deg` },
    ]);

    mockWithSpring.mockClear();
    await act(() => {
      mockPan.onFinalize?.();
    });
    expect(mockWithSpring).toHaveBeenCalledWith(0, Motion.previewTiltSettle);
    expect(readGlintStyle().opacity).toBe(0);
  });

  it('resets tilt and disables gesture when loading turns true mid-gesture', async () => {
    const { rerenderWith } = await renderStage({ loading: false });
    await act(() => {
      mockPan.onActivate?.();
      mockPan.onUpdate?.({ translationX: EXPECTED_STAGE / 4, translationY: -EXPECTED_STAGE / 4 });
    });
    expect(readGlintStyle().opacity).toBe(1);

    mockWithSpring.mockClear();
    mockWithTiming.mockClear();
    await rerenderWith({ loading: true });

    expect(mockPan.enabled).toBe(false);
    expect(mockWithSpring).toHaveBeenCalledWith(0, Motion.previewTiltSettle);
    expect(mockWithTiming).toHaveBeenCalledWith(0, expect.objectContaining({ duration: Motion.quickGlideMs }));
    expect(readStageStyle()).toEqual({
      transform: [
        { perspective: Motion.previewPerspective },
        { rotateX: '0deg' },
        { rotateY: '0deg' },
      ],
    });
  });

  it('disables gesture, locks tilt to 0 and omits glint under reduced motion', async () => {
    mockReduceMotion = true;
    await renderStage();
    expect(mockPan.enabled).toBe(false);
    expect(screen.queryByTestId('preview-glint')).toBeNull();

    await act(() => {
      mockPan.onActivate?.();
      mockPan.onUpdate?.({ translationX: 120, translationY: -120 });
    });
    expect(readStageStyle()).toEqual({
      transform: [
        { perspective: Motion.previewPerspective },
        { rotateX: '0deg' },
        { rotateY: '0deg' },
      ],
    });
  });

  it.each([
    ['light', LightColors],
    ['dark', DarkColors],
  ] as const)('uses %s theme glint and stage tokens', async (mode, palette) => {
    await renderStage({}, mode);
    expect(screen.getByTestId('preview-stage')).toHaveStyle({ backgroundColor: palette.segment });
    expect(screen.getByTestId('preview-glint')).toHaveStyle({ backgroundColor: palette.glint });
  });
});
