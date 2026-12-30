/** Tests A1 Cutout Subject Lift: clipped scan beam, lift gating, Peek crossfade, video continuity, and reduced motion. */
import React from 'react';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { CropCanvas } from '../../components/CropCanvas';
import { CanvasWorking } from '../../components/EditorScreen/CanvasWorking';
import { CutoutTools } from '../../components/EditorScreen/cutout/CutoutTools';
import { FrameCutoutTools } from '../../components/EditorScreen/cutout/FrameCutoutTools';
import type { CutoutState } from '../../components/EditorScreen/cutout/useCutout';
import { EditorCanvas } from '../../components/EditorScreen/EditorCanvas';
import type { EditorSettings } from '../../components/EditorScreen/useEditorSettings';
import { WaStickerBridge } from '../../native/waSticker';
import { ThemeProvider } from '../../ThemeContext';
import { DarkColors, LightColors, Motion, Radii } from '../../theme';
import type { LoadedMedia } from '../../types';

let mockReduceMotion = false;
const mockHaptic = jest.fn();
const mockWithSpring = jest.fn((to: number, _cfg?: unknown) => to);
const mockWithRepeat = jest.fn((anim: unknown, _count?: number, _reverse?: boolean) => anim);
const mockWithTiming = jest.fn((to: number, _cfg?: unknown) => to);
const mockWithSequence = jest.fn((...vals: unknown[]) => vals[vals.length - 1]);
const mockCancelAnimation = jest.fn();
const mockVideoMount = jest.fn();

jest.mock('react-native-reanimated', () => {
  const mock = jest.requireActual<Record<string, unknown>>('react-native-reanimated/mock');
  return {
    ...mock,
    useReducedMotion: () => mockReduceMotion,
    withSpring: (to: number, cfg?: unknown, done?: (finished: boolean) => void) => {
      mockWithSpring(to, cfg);
      if (done) done(true);
      return to;
    },
    withRepeat: (anim: unknown, count?: number, reverse?: boolean) => {
      mockWithRepeat(anim, count, reverse);
      return anim;
    },
    withTiming: (to: number, cfg?: unknown, done?: (finished: boolean) => void) => {
      mockWithTiming(to, cfg);
      if (done) done(true);
      return to;
    },
    withSequence: (...vals: unknown[]) => mockWithSequence(...vals),
    cancelAnimation: (sv: unknown) => mockCancelAnimation(sv),
  };
});

jest.mock('../../motion', () => {
  const actual = jest.requireActual<typeof import('../../motion')>('../../motion');
  return { ...actual, haptic: (kind: string) => mockHaptic(kind) };
});

jest.mock('../../components/LoopingVideoPreview', () => ({
  LoopingVideoPreview: ({ uri }: { uri: string }) => {
    mockVideoMount(uri);
    return null;
  },
}));

const PHOTO: LoadedMedia = {
  uri: 'file://photo.jpg', kind: 'static', width: 800, height: 800, durationMs: 0, mimeType: 'image/jpeg',
};
const VIDEO: LoadedMedia = {
  uri: 'file://clip.mp4', kind: 'video', width: 720, height: 1280, durationMs: 3000, mimeType: 'video/mp4',
};

const wrap = (ui: React.ReactElement, mode: 'light' | 'dark' = 'light') => (
  <GestureHandlerRootView><ThemeProvider initialMode={mode}>{ui}</ThemeProvider></GestureHandlerRootView>
);

const layoutCrop = () =>
  fireEvent(screen.getByTestId('crop-canvas-root'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 320, height: 320 } },
  });

/** The cut-out picture reached the screen; only then it may arrive. */
const loadCut = () => fireEvent(screen.getByTestId('cutout-result-image'), 'load');

const cropProps = (overrides: Partial<React.ComponentProps<typeof CropCanvas>> = {}) => ({
  media: PHOTO,
  crop: { x: 0, y: 0, width: 1, height: 1 },
  aspectLock: 'free' as const,
  onCommitCrop: jest.fn(),
  cornerRadiusRatio: 0,
  borderStyle: 'none' as const,
  borderWidthPx: 0,
  texts: [],
  textLayouts: {},
  selectedTextId: null,
  onSelectText: jest.fn(),
  onEditText: jest.fn(),
  onChangeTextBox: jest.fn(),
  onToggleTextLock: jest.fn(),
  cutoutBackdrop: { opacity: 0.3, tint: '#111111', solid: false },
  subjectOutline: { color: '#FFFFFF', radius512: 8, clipAtEdge: true },
  ...overrides,
});

function makeEditorSettings(mode: 'cutout' | 'trim', showOriginal: boolean): EditorSettings {
  return {
    mode,
    crop: { x: 0, y: 0, width: 1, height: 1 },
    aspectLock: 'free',
    gifAreas: [],
    gifArea: null,
    unlockedCropMode: 'free',
    setCrop: jest.fn(),
    cornerRadiusRatio: 0.105,
    borderStyle: 'none',
    borderWidthPx: 0,
    borderKind: 'smooth',
    borderGapPx: 0,
    borderColor: '#FFFFFF',
    cornerFill: { mode: 'off', softness: 35, depth: 25, corners: 15 },
    cornerFillOpen: false,
    cornerRepairPreview: null,
    tilt: { previewDeg: 0 },
    horizon: { active: false, points: [], commitPoints: jest.fn() },
    orienting: false,
    orientation: { turns: 0, flipH: false },
    cropTool: 'format',
    cropHelp: { magnet: false, grid: false, zoom: false, hintSeen: true, flash: null, tapped: jest.fn() },
    applyCropPreset: jest.fn(),
    canBackToVideo: false,
    backToVideo: jest.fn(),
    memeTexts: {
      texts: [], selectedId: null, removed: null, select: jest.fn(),
      edit: jest.fn(), setBox: jest.fn(), toggleLock: jest.fn(), undoRemove: jest.fn(),
    },
    lines: { addStroke: jest.fn(), eraseWith: jest.fn() },
    art: {
      layerTab: 'text', penColor: '#FFFFFF', penBrush: 'marker', penSize: 8, penShape: 'free',
      eraser: false, eraserSize: 20, frameCutout: true, frameBackground: null,
      frameOutlinePx: 8, frameOutlineColor: '#FFFFFF',
    },
    trimStartMs: 0,
    trimEndMs: 3000,
    speedMultiplier: 1,
    playback: 'loop',
    reverse: false,
    trimFine: null,
    scrubMs: null,
    parkedMs: null,
    playheadMs: 500,
    setPlayheadMs: jest.fn(),
    cutout: {
      available: false, on: false, active: false, activeUri: null, error: null, hint: null, glow: [],
      outlinePx: 8, outlineColor: '#FFFFFF', backdropOpacity: 0.3, backdropTint: '#111111',
      backdropInSticker: false, clipAtEdge: true, showOriginal, pen: null, shape: 'brush', ringKind: 'subject',
      brushSize: 28, subjects: [], chosen: [], searchState: 'found', pendingStrokes: [], addStroke: jest.fn(),
      smooth: 30,
    },
    frameCutout: {
      preview: { stillUri: 'file://still.png', cutoutUri: 'file://frame-cut.png', atMs: 1500, center: { x: 0.5, y: 0.5 } },
      stillUri: 'file://still.png',
      working: false,
      error: null,
    },
  } as unknown as EditorSettings;
}

describe('A1 Cutout Subject Lift', () => {
  beforeEach(() => {
    mockReduceMotion = false;
    jest.restoreAllMocks();
    jest.clearAllMocks();
    jest.spyOn(WaStickerBridge, 'getAppearanceMode').mockResolvedValue('light');
  });

  it('renders clipped glint scan beam in light/dark mode and cancels on unmount', async () => {
    const light = await render(wrap(<CanvasWorking label="Hintergrund wird entfernt …" />, 'light'));
    const overlay = screen.getByTestId('canvas-working-overlay');
    expect(overlay.props.pointerEvents).toBe('none');
    expect(overlay).toHaveStyle({ borderRadius: Radii.card, overflow: 'hidden' });
    expect(screen.getByLabelText('Hintergrund wird entfernt …').props.accessibilityRole).toBe('progressbar');
    expect(screen.getByTestId('cutout-scan-beam')).toHaveStyle({ backgroundColor: LightColors.glint });
    expect(mockWithRepeat).toHaveBeenCalled();
    expect(mockWithTiming).toHaveBeenCalledWith(1, expect.objectContaining({ duration: Motion.cutoutScanMs }));
    await light.unmount();
    expect(mockCancelAnimation).toHaveBeenCalled();

    jest.spyOn(WaStickerBridge, 'getAppearanceMode').mockResolvedValue('dark');
    await render(wrap(<CanvasWorking label="Hintergrund wird entfernt …" />, 'dark'));
    expect(screen.getByTestId('cutout-scan-beam')).toHaveStyle({ backgroundColor: DarkColors.glint });
  });

  it('disables scan beam under reduced motion while keeping the static pill', async () => {
    mockReduceMotion = true;
    await render(wrap(<CanvasWorking label="Hintergrund wird entfernt …" />));
    expect(screen.getByLabelText('Hintergrund wird entfernt …')).toBeTruthy();
    expect(screen.queryByTestId('cutout-scan-beam')).toBeNull();
    expect(mockWithRepeat).not.toHaveBeenCalled();
  });

  it('lifts once on genuine new cutout arrival, never on refinement or Peek release', async () => {
    const { rerender, unmount } = await render(wrap(<CropCanvas {...cropProps({ cutoutUri: null, cutoutWorking: true })} />, 'light'));
    await layoutCrop();
    expect(mockHaptic).not.toHaveBeenCalled();

    await rerender(wrap(<CropCanvas {...cropProps({ cutoutUri: 'file://cutout-1.png', cutoutWorking: false })} />, 'light'));
    expect(mockHaptic).not.toHaveBeenCalled();
    await loadCut();
    expect(screen.getByTestId('cutout-original-image')).toBeTruthy();
    expect(screen.getByTestId('cutout-result-image')).toBeTruthy();
    expect(screen.getByTestId('cutout-backdrop-layer')).toHaveStyle({ backgroundColor: LightColors.cutoutScrim });
    expect(mockHaptic).toHaveBeenCalledTimes(1);
    expect(mockHaptic).toHaveBeenCalledWith('snap');
    expect(mockWithTiming).toHaveBeenCalledWith(Motion.cutoutLiftScale, expect.any(Object));
    expect(mockWithSpring).toHaveBeenCalledWith(1, Motion.cutoutLift);

    mockHaptic.mockClear();
    mockWithSpring.mockClear();
    await rerender(wrap(<CropCanvas {...cropProps({ cutoutUri: 'file://cutout-2.png', cutoutWorking: false })} />, 'light'));
    expect(mockHaptic).not.toHaveBeenCalled();
    expect(mockWithSpring).not.toHaveBeenCalledWith(1, Motion.cutoutLift);

    mockCancelAnimation.mockClear();
    await rerender(wrap(<CropCanvas {...cropProps({ cutoutUri: 'file://cutout-2.png', cutoutPeeking: true })} />, 'light'));
    expect(mockCancelAnimation).toHaveBeenCalled();
    expect(mockWithTiming).toHaveBeenCalledWith(0, expect.objectContaining({ duration: Motion.quickGlideMs }));

    await rerender(wrap(<CropCanvas {...cropProps({ cutoutUri: 'file://cutout-2.png', cutoutPeeking: false })} />, 'light'));
    expect(mockWithTiming).toHaveBeenCalledWith(1, expect.objectContaining({ duration: Motion.quickGlideMs }));
    expect(mockHaptic).not.toHaveBeenCalled();
    expect(mockWithSpring).not.toHaveBeenCalledWith(1, Motion.cutoutLift);

    await unmount();
    expect(mockCancelAnimation).toHaveBeenCalled();
  });

  it('uses dark cutoutScrim and skips lift on restored draft mount', async () => {
    jest.spyOn(WaStickerBridge, 'getAppearanceMode').mockResolvedValue('dark');
    await render(wrap(<CropCanvas {...cropProps({ cutoutUri: 'file://restored.png', cutoutWorking: false })} />, 'dark'));
    await layoutCrop();
    expect(screen.getByTestId('cutout-backdrop-layer')).toHaveStyle({ backgroundColor: DarkColors.cutoutScrim });
    expect(mockHaptic).not.toHaveBeenCalled();
    expect(mockWithSpring).not.toHaveBeenCalledWith(1, Motion.cutoutLift);
  });

  it('never re-triggers Subject Lift when returning from Trimmen with the same frame cutout', async () => {
    const { rerender } = await render(wrap(<CropCanvas {...cropProps({ cutoutUri: null, cutoutWorking: true })} />));
    await layoutCrop();
    await rerender(wrap(<CropCanvas {...cropProps({ cutoutUri: 'file://frame-1.png', cutoutWorking: false })} />));
    await loadCut();
    expect(mockHaptic).toHaveBeenCalledTimes(1);

    mockHaptic.mockClear();
    mockWithSpring.mockClear();
    await rerender(wrap(<CropCanvas {...cropProps({ media: VIDEO, cutoutUri: null, videoRenderer: () => null })} />));
    await rerender(wrap(<CropCanvas {...cropProps({ cutoutUri: 'file://frame-1.png' })} />));
    expect(mockHaptic).not.toHaveBeenCalled();
    expect(mockWithSpring).not.toHaveBeenCalledWith(1, Motion.cutoutLift);
  });

  it('disables Subject Lift spring under reduced motion', async () => {
    mockReduceMotion = true;
    const { rerender } = await render(wrap(<CropCanvas {...cropProps({ cutoutUri: null, cutoutWorking: true })} />));
    await layoutCrop();
    await rerender(wrap(<CropCanvas {...cropProps({ cutoutUri: 'file://cutout-rm.png', cutoutWorking: false })} />));
    await loadCut();
    expect(screen.getByTestId('cutout-result-image')).toBeTruthy();
    expect(mockWithSpring).not.toHaveBeenCalledWith(1, Motion.cutoutLift);
    expect(mockWithSequence).not.toHaveBeenCalled();
  });

  it('keeps LoopingVideoPreview unmounted on Video/GIF Peek and cleans up Peek state on exit', async () => {
    const { rerender } = await render(
      wrap(<EditorCanvas s={makeEditorSettings('cutout', false)} media={VIDEO} isAnimated paused={false} reservedBottom={200} />)
    );
    await layoutCrop();
    expect(mockVideoMount).not.toHaveBeenCalled();
    expect(screen.getByTestId('cutout-result-image')).toBeTruthy();

    await rerender(wrap(<EditorCanvas s={makeEditorSettings('cutout', true)} media={VIDEO} isAnimated paused={false} reservedBottom={200} />));
    expect(mockVideoMount).not.toHaveBeenCalled();
    expect(screen.getByTestId('cutout-original-image')).toBeTruthy();

    mockHaptic.mockClear();
    await rerender(wrap(<EditorCanvas s={makeEditorSettings('cutout', false)} media={VIDEO} isAnimated paused={false} reservedBottom={200} />));
    expect(mockVideoMount).not.toHaveBeenCalled();
    expect(mockHaptic).not.toHaveBeenCalled();

    const onPeek = jest.fn();
    const frameTools = await render(
      wrap(
        <FrameCutoutTools
          on onToggle={jest.fn()} options={{ accuracy: 'fast', area: 'crop' }} onOptions={jest.fn()}
          onPreview={jest.fn()} ready outlinePx={8} onChangeOutline={jest.fn()} outlineColor="#FFFFFF"
          onSelectOutlineColor={jest.fn()} background={null} onSelectBackground={jest.fn()}
          recentColors={[]} onRememberColor={jest.fn()} working={false} onPeek={onPeek}
        />
      )
    );
    await fireEvent(screen.getByLabelText('Vorher, gedrückt halten'), 'pressIn');
    expect(onPeek).toHaveBeenCalledWith(true);
    onPeek.mockClear();
    await fireEvent.press(screen.getByRole('tab', { name: 'Rand' }));
    expect(onPeek).toHaveBeenCalledWith(false);
    await frameTools.unmount();

    const setShowOriginal = jest.fn();
    const photoCutout = {
      ...makeEditorSettings('cutout', false).cutout,
      on: true,
      active: true,
      putPenDown: jest.fn(),
      setShowOriginal,
      setSizing: jest.fn(),
    } as unknown as CutoutState;
    const photoTools = await render(wrap(<CutoutTools cutout={photoCutout} recentColors={[]} onRememberColor={jest.fn()} />));
    setShowOriginal.mockClear();
    await fireEvent.press(screen.getByRole('tab', { name: 'Rand' }));
    expect(setShowOriginal).toHaveBeenCalledWith(false);
    await photoTools.unmount();
    expect(setShowOriginal).toHaveBeenCalledWith(false);
  });
});
