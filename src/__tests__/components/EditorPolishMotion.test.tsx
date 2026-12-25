/** Verifies Milestone 6 (C8–C10) editor polish animations, interruptibility, and reduced-motion fallbacks. */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { CropEdgeGuides } from '../../components/CropCanvas/CropEdgeGuides';
import type { Guides } from '../../components/CropCanvas/DraggableText';
import { MemeTextLayer } from '../../components/CropCanvas/MemeTextLayer';
import { EditorTopBar } from '../../components/EditorScreen/EditorTopBar';
import { ModeBar } from '../../components/EditorScreen/ModeBar';
import { SoundRow } from '../../components/EditorScreen/sound/SoundRow';
import { DEFAULT_SOUND_EXTRAS, type StickerSound } from '../../components/EditorScreen/sound/useStickerSound';
import type { MemeTextBox } from '../../types';
import { WaStickerBridge } from '../../native/waSticker';
import { ThemeProvider } from '../../ThemeContext';
import { Motion } from '../../theme';

let mockReduceMotion = false;
let mockDeferTimingCbs = false;
const mockPendingTimingCbs: ((finished: boolean) => void)[] = [];
const mockWithTiming = jest.fn();
const mockWithSpring = jest.fn();
const mockWithSequence = jest.fn();
const mockCancelAnimation = jest.fn();
let mockCapturedOnGuides: ((g: Guides | null) => void) | null = null;

jest.mock('react-native-reanimated', () => {
  const ReactActual = jest.requireActual<typeof import('react')>('react');
  const actual = jest.requireActual<typeof import('react-native-reanimated')>('react-native-reanimated/mock');
  return {
    ...actual,
    useReducedMotion: () => mockReduceMotion,
    useSharedValue: <T,>(init: T) => {
      const ref = ReactActual.useRef<ReturnType<typeof actual.useSharedValue<T>> | null>(null);
      if (ref.current === null) {
        ref.current = actual.useSharedValue(init);
      }
      return ref.current;
    },
    cancelAnimation: (sv: unknown) => {
      mockCancelAnimation(sv);
    },
    withTiming: (toValue: unknown, config?: unknown, cb?: (finished: boolean) => void) => {
      mockWithTiming(toValue, config);
      if (cb) {
        if (mockDeferTimingCbs) mockPendingTimingCbs.push(cb);
        else cb(true);
      }
      return toValue;
    },
    withSpring: (toValue: unknown, config?: unknown, cb?: (finished: boolean) => void) => {
      mockWithSpring(toValue, config);
      cb?.(true);
      return toValue;
    },
    withSequence: (...anims: unknown[]) => {
      mockWithSequence(...anims);
      return anims[anims.length - 1];
    },
  };
});

jest.mock('../../components/CropCanvas/DraggableText', () => ({
  DraggableText: (props: { onGuides: (g: Guides | null) => void }) => {
    mockCapturedOnGuides = props.onGuides;
    return null;
  },
}));

const wrap = (ui: React.ReactNode) => render(<GestureHandlerRootView><ThemeProvider>{ui}</ThemeProvider></GestureHandlerRootView>);

async function flushTiming(finished: boolean) {
  await act(async () => {
    const cbs = mockPendingTimingCbs.splice(0);
    for (const cb of cbs) cb(finished);
    await Promise.resolve();
  });
}

function makeSound(): StickerSound {
  return {
    source: 'off',
    draft: { source: 'off', uri: null, placement: { linked: true, shiftMs: 0, fromMs: 0, toMs: 3000 }, volume: 100, extras: DEFAULT_SOUND_EXTRAS },
    hasOwnSound: false,
    checkingOwnSound: false,
    info: null,
    laneInfo: null,
    placement: { linked: true, shiftMs: 0, fromMs: 0, toMs: 3000 },
    volume: 100,
    volumePoints: [],
    setVolumePoints: jest.fn(),
    extras: DEFAULT_SOUND_EXTRAS,
    muted: false,
    silenced: false,
    failed: false,
    followPicture: jest.fn(),
    builtUri: null,
    choose: jest.fn(async () => 'ok' as const),
    removeOwn: jest.fn(),
    canRestoreOwn: false,
    restoreOwn: jest.fn(),
    setVolume: jest.fn(),
    setExtras: jest.fn(),
    toggleMuted: jest.fn(),
    toggleSilenced: jest.fn(),
    canFit: false,
    fit: jest.fn(),
    toggleLinked: jest.fn(),
    slide: jest.fn(),
    moveEdge: jest.fn(),
    nudge: jest.fn(),
    moveWindow: jest.fn(),
    forSave: jest.fn(async () => null),
  };
}

function LayerHost({ editing = true }: { editing?: boolean }) {
  const draft = useSharedValue<{ id: string; box: MemeTextBox } | null>(null);
  return (
    <MemeTextLayer
      cropPx={{ left: 0, top: 0, width: 200, height: 200 }}
      draft={draft}
      cornerRadiusRatio={0}
      texts={[
        {
          id: 't1',
          text: 'Hi',
          box: { x: 0.5, y: 0.5, w: 0.4, h: 0.2 },
          style: { font: 'meme', color: '#fff', outlineColor: '#000', outlinePx: 0, bold: false, italic: false, underline: false, strike: false, caps: false },
        },
      ]}
      layouts={{}}
      selectedId="t1"
      editing={editing}
      onSelect={jest.fn()}
      onEdit={jest.fn()}
      onChangeBox={jest.fn()}
      onToggleLock={jest.fn()}
    />
  );
}

beforeEach(() => {
  mockReduceMotion = false;
  mockDeferTimingCbs = false;
  mockPendingTimingCbs.length = 0;
  mockCapturedOnGuides = null;
  jest.clearAllMocks();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('EditorTopBar & ModeBar icon polish (C8)', () => {
  it('nudges undo/redo and pulses Mein Stil on press, interruptibly, and skips under reduced motion', async () => {
    const onUndo = jest.fn();
    const onRedo = jest.fn();
    const onStyle = jest.fn();
    const { rerender } = await wrap(
      <EditorTopBar onHome={jest.fn()} onDone={jest.fn()} canUndo canRedo onUndo={onUndo} onRedo={onRedo} onStyle={onStyle} />
    );

    await fireEvent.press(screen.getByLabelText('Rückgängig'));
    await fireEvent.press(screen.getByLabelText('Rückgängig'));
    await fireEvent.press(screen.getByLabelText('Wiederholen'));
    await fireEvent.press(screen.getByLabelText('Mein Stil'));

    expect(onUndo).toHaveBeenCalledTimes(2);
    expect(onRedo).toHaveBeenCalledTimes(1);
    expect(onStyle).toHaveBeenCalledTimes(1);
    expect(mockCancelAnimation).toHaveBeenCalled();
    expect(mockWithTiming).toHaveBeenCalledWith(-Motion.iconNudgeDeg, expect.any(Object));
    expect(mockWithTiming).toHaveBeenCalledWith(Motion.iconNudgeDeg, expect.any(Object));
    expect(mockWithTiming).toHaveBeenCalledWith(Motion.iconPulseScale, expect.any(Object));
    expect(mockWithSpring).toHaveBeenCalledWith(0, Motion.snap);
    expect(mockWithSpring).toHaveBeenCalledWith(1, Motion.snap);

    jest.clearAllMocks();
    mockReduceMotion = true;
    await rerender(
      <GestureHandlerRootView><ThemeProvider>
        <EditorTopBar onHome={jest.fn()} onDone={jest.fn()} canUndo canRedo onUndo={onUndo} onRedo={onRedo} onStyle={onStyle} />
      </ThemeProvider></GestureHandlerRootView>
    );
    await fireEvent.press(screen.getByLabelText('Rückgängig'));
    await fireEvent.press(screen.getByLabelText('Mein Stil'));
    expect(mockWithSequence).not.toHaveBeenCalled();
  });

  it('pops active tab icon on selection and cropPage change while skipping under reduced motion', async () => {
    const { rerender } = await wrap(
      <ModeBar mode="crop" onSelectMode={jest.fn()} modes={['crop', 'text', 'look']} layerTab="pen" cropPage={0} />
    );
    expect(mockWithSequence).not.toHaveBeenCalled();

    await rerender(
      <GestureHandlerRootView><ThemeProvider>
        <ModeBar mode="crop" onSelectMode={jest.fn()} modes={['crop', 'text', 'look']} layerTab="pen" cropPage={1} />
      </ThemeProvider></GestureHandlerRootView>
    );
    expect(mockWithSequence).toHaveBeenCalledTimes(1);
    expect(mockWithTiming).toHaveBeenCalledWith(0.92, expect.any(Object));
    expect(mockWithTiming).toHaveBeenCalledWith(1.06, expect.any(Object));

    jest.clearAllMocks();
    mockReduceMotion = true;
    await rerender(
      <GestureHandlerRootView><ThemeProvider>
        <ModeBar mode="text" onSelectMode={jest.fn()} modes={['crop', 'text', 'look']} layerTab="pen" cropPage={1} />
      </ThemeProvider></GestureHandlerRootView>
    );
    expect(mockWithSequence).not.toHaveBeenCalled();
  });
});

type JsonNode = { type?: unknown; props?: Record<string, unknown>; children?: JsonNode[] | null };
function collectNodes(node: JsonNode | JsonNode[] | null, pred: (n: JsonNode) => boolean): JsonNode[] {
  if (!node) return [];
  if (Array.isArray(node)) return node.flatMap((c) => collectNodes(c, pred));
  return [...(pred(node) ? [node] : []), ...collectNodes(node.children ?? null, pred)];
}

describe('Snap guide pulse & fade (C9)', () => {
  const findLines = () =>
    collectNodes(screen.toJSON() as JsonNode | null, (n) => n.type === 'RNSVGLine' || n.type === 'Line');

  it('pulses CropEdgeGuides strokeWidth/opacity on snap and retains guides until quickGlide(0) completes', async () => {
    mockDeferTimingCbs = true;
    const box = { left: 0, top: 0, width: 200, height: 200 };
    await wrap(<CropEdgeGuides guides={{ x: { position: 0.5, snapped: true }, y: null }} box={box} />);

    expect(mockWithTiming).toHaveBeenCalledWith(1, { duration: Motion.snapGuidePulseMs });
    expect(findLines()).toHaveLength(1);

    await screen.rerender(
      <GestureHandlerRootView><ThemeProvider>
        <CropEdgeGuides guides={{ x: null, y: null }} box={box} />
      </ThemeProvider></GestureHandlerRootView>
    );
    expect(findLines()).toHaveLength(1);

    await flushTiming(true);
    expect(findLines()).toHaveLength(0);
  });

  it('hides CropEdgeGuides immediately under reduced motion', async () => {
    mockReduceMotion = true;
    const box = { left: 0, top: 0, width: 200, height: 200 };
    await wrap(<CropEdgeGuides guides={{ x: { position: 0.5, snapped: true }, y: null }} box={box} />);
    expect(findLines()).toHaveLength(1);
    expect(mockWithTiming).not.toHaveBeenCalled();

    await screen.rerender(
      <GestureHandlerRootView><ThemeProvider>
        <CropEdgeGuides guides={{ x: null, y: null }} box={box} />
      </ThemeProvider></GestureHandlerRootView>
    );
    expect(findLines()).toHaveLength(0);
    expect(mockWithTiming).not.toHaveBeenCalled();
  });

  it('deduplicates MemeTextLayer guides, applies rotate+scaleY order, and fades on release', async () => {
    mockDeferTimingCbs = true;
    await wrap(<LayerHost editing />);

    await act(async () => {
      mockCapturedOnGuides?.({ x: [0.5], y: [], angle: { deg: 45, x: 0.5, y: 0.5 } });
    });
    expect(mockWithTiming).toHaveBeenCalledWith(1, { duration: Motion.snapGuidePulseMs });
    expect(JSON.stringify(screen.toJSON())).toContain('"rotate":"45deg"');

    mockWithTiming.mockClear();
    await act(async () => {
      mockCapturedOnGuides?.({ x: [0.5], y: [], angle: { deg: 45, x: 0.5, y: 0.5 } });
    });
    expect(mockWithTiming).not.toHaveBeenCalled();

    await act(async () => {
      mockCapturedOnGuides?.(null);
    });
    expect(JSON.stringify(screen.toJSON())).toContain('"rotate":"45deg"');

    await flushTiming(true);
    expect(JSON.stringify(screen.toJSON())).not.toContain('"rotate":"45deg"');
  });
});

describe('SoundRow recorder physics & WaveBar (C10)', () => {
  it('tracks drag on UI thread, rotates trash lid, clicks lock pill, and animates WaveBar', async () => {
    jest.useFakeTimers();
    jest.spyOn(WaStickerBridge, 'requestMicPermission').mockResolvedValue(true);
    jest.spyOn(WaStickerBridge, 'startSoundRecording').mockResolvedValue(undefined);
    jest.spyOn(WaStickerBridge, 'cancelSoundRecording').mockResolvedValue(undefined);
    jest.spyOn(WaStickerBridge, 'getRecordingLevel').mockResolvedValue({ level: 0.8, elapsedMs: 600 });

    await wrap(<SoundRow sound={makeSound()} animated={false} />);
    const mic = screen.getByLabelText('Aufnehmen (gedrückt halten)');
    await act(async () => { await fireEvent(mic, 'responderGrant', { nativeEvent: { pageX: 200, pageY: 200 } }); });
    await act(async () => { await fireEvent(mic, 'responderGrant', { nativeEvent: { pageX: 200, pageY: 200 } }); });

    expect(screen.getByText('Weg')).toBeOnTheScreen();
    await act(async () => { jest.advanceTimersByTime(95); await Promise.resolve(); });
    expect(mockWithTiming).toHaveBeenCalledWith(expect.any(Number), { duration: 85 });

    await act(async () => {
      await fireEvent(mic, 'responderMove', { nativeEvent: { pageX: 200 - Motion.recordCancelPx / 2, pageY: 200 } });
      jest.advanceTimersByTime(95);
      await Promise.resolve();
    });
    expect(WaStickerBridge.cancelSoundRecording).not.toHaveBeenCalled();
    expect(JSON.stringify(screen.toJSON())).toContain('"-22.5deg"');

    await act(async () => {
      await fireEvent(mic, 'responderMove', { nativeEvent: { pageX: 200, pageY: 200 - Motion.recordLockPx } });
    });
    expect(screen.getByLabelText('Aufnahme verwerfen')).toBeOnTheScreen();
    expect(mockWithSpring).toHaveBeenCalledWith(1, Motion.snap);
    jest.useRealTimers();
  });

  it('disables lock click spring and WaveBar timing under reduced motion', async () => {
    mockReduceMotion = true;
    jest.spyOn(WaStickerBridge, 'requestMicPermission').mockResolvedValue(true);
    jest.spyOn(WaStickerBridge, 'startSoundRecording').mockResolvedValue(undefined);
    jest.spyOn(WaStickerBridge, 'cancelSoundRecording').mockResolvedValue(undefined);

    await wrap(<SoundRow sound={makeSound()} animated={false} />);
    const mic = screen.getByLabelText('Aufnehmen (gedrückt halten)');
    await act(async () => { await fireEvent(mic, 'responderGrant', { nativeEvent: { pageX: 200, pageY: 200 } }); });
    await act(async () => { await fireEvent(mic, 'responderGrant', { nativeEvent: { pageX: 200, pageY: 200 } }); });

    mockWithTiming.mockClear();
    mockWithSpring.mockClear();
    await act(async () => {
      await fireEvent(mic, 'responderMove', { nativeEvent: { pageX: 200, pageY: 200 - Motion.recordLockPx } });
    });
    expect(screen.getByLabelText('Aufnahme beenden')).toBeOnTheScreen();
    expect(mockWithSpring).not.toHaveBeenCalled();
    expect(mockWithTiming).not.toHaveBeenCalled();
  });
});
