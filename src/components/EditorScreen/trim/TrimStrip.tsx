import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type GestureResponderEvent, type LayoutChangeEvent, View } from 'react-native';
import { haptic } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Motion, Space, TrimLayout } from '../../../theme';
import { HANDLE, styles } from './trimStripStyles';
import { formatTime } from '../crop/editorFormat';
import {
  type Edge,
  FRAME_MS,
  MIN_CLIP_MS,
  fineZoom,
  frameNumber,
  moveEdge,
  pickEdge,
  snapToFrame,
  snapToPlayhead,
} from './trimMath';
import { FrameHead, TrimTimeBubble } from './TrimReadout';
import { CutButtons } from './CutButtons';
import { Grip, PlayheadZoom, RangeFrames, StepButton, ZoomedFrames } from './StripFrames';
import { FrameTimeline, type FrameSelection } from './FramesPanel';
import { useBackGestureGuard } from './useBackGestureGuard';

export type TrimEdge = Edge;

interface TrimStripProps {
  durationMs: number;
  height: number;
  frameSelection?: FrameSelection;
  startMs: number;
  endMs: number;
  playheadMs: number;
  thumbnails: string[];
  onChangeRange: (startMs: number, endMs: number) => void;
  /** Time the canvas should show while a handle is held (null = play normally). */
  onScrubChange: (ms: number | null) => void;
  /** Handle being set frame by frame, or null. */
  fine: TrimEdge | null;
  onFineChange: (edge: TrimEdge | null) => void;
  /** Playhead the user stopped or dragged (null while playing); handles snap onto it. */
  parkedMs: number | null;
  /** Dragging the white playhead parks it where the finger lets go. */
  onPark: (ms: number) => void;
  /** "Anfang" / "Ende" at the stopped playhead. */
  onCut: (edge: Edge) => void;
}

const MOVE_SLOP = 6;
const LONG_PRESS_MS = 350;

/**
 * Filmstrip with orange start and end handles. Holding a handle still for a
 * moment zooms the strip in so the handle moves frame by frame; ‹ › then step
 * single frames until "Fertig". Holding the white playhead zooms in the same way
 * while the finger stays down; letting go shows "Anfang | Ende" at the line.
 */
export function TrimStrip({
  durationMs,
  height,
  frameSelection,
  startMs,
  endMs,
  playheadMs,
  thumbnails,
  onChangeRange,
  onScrubChange,
  fine,
  onFineChange,
  parkedMs,
  onPark,
  onCut,
}: TrimStripProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const { ref: guardRef, onLayout: guardLayout, remeasure: guardRemeasure } = useBackGestureGuard();
  const [held, setHeld] = useState<Edge | null>(null);
  /** Playhead under the finger while it is dragged. */
  const [dragMs, setDragMs] = useState<number | null>(null);
  const dragMsRef = useRef<number | null>(null);
  /** Playhead held still: zoomed strip, frame by frame, until the finger lifts. */
  const [playFine, setPlayFine] = useState(false);
  const snapped = useRef(false);
  const scrubbing = useRef(false);
  const dur = Math.max(1, durationMs);
  const canTrim = durationMs > MIN_CLIP_MS;
  const drag = useRef<{ edge: Edge | null; x: number; ms: number; lastX: number; moved: boolean; fine: boolean }>({
    edge: null,
    x: 0,
    ms: 0,
    lastX: 0,
    moved: false,
    fine: false,
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const range = useRef({ startMs, endMs });
  useLayoutEffect(() => {
    range.current = { startMs, endMs };
  }, [startMs, endMs]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  /** Latest edge time, for gesture handlers (may be ahead of the props). */
  const edgeMs = (edge: Edge) => (edge === 'start' ? range.current.startMs : range.current.endMs);
  /** Edge time from props, for rendering. */
  const shownMs = (edge: Edge) => (edge === 'start' ? startMs : endMs);
  const zoom = fineZoom(dur, width);
  /** Handle centre on the strip as drawn (kept inside the strip). */
  const handleX = (ms: number) => Math.min(width - HANDLE / 2, Math.max(HANDLE / 2, (ms / dur) * width));

  const setEdge = (edge: Edge, raw: number) => {
    const { startMs: s, endMs: e } = range.current;
    const ms = fine ? raw : snapToPlayhead(raw, parkedMs, Motion.trimSnapMs);
    const onPlayhead = !fine && parkedMs !== null && ms === parkedMs;
    if (onPlayhead && !snapped.current) haptic('snap');
    snapped.current = onPlayhead;
    const [ns, ne] = moveEdge(edge, ms, s, e, dur);
    const next = edge === 'start' ? ns : ne;
    if (fine && frameNumber(next) !== frameNumber(edgeMs(edge))) haptic('tick');
    range.current = { startMs: ns, endMs: ne };
    onChangeRange(ns, ne);
    onScrubChange(next);
  };

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const grant = (e: GestureResponderEvent) => {
    const x = e.nativeEvent.locationX;
    if (fine) {
      drag.current = { edge: fine, x, ms: edgeMs(fine), lastX: x, moved: false, fine: true };
      return;
    }
    const edge = canTrim ? pickEdge(
      x,
      handleX(range.current.startMs),
      handleX(range.current.endMs),
      HANDLE,
      TrimLayout.handleGrabInner,
      TrimLayout.handleGrabOuter
    ) : null;
    drag.current = { edge, x, ms: edge ? edgeMs(edge) : 0, lastX: x, moved: false, fine: false };
    if (!edge) {
      // Anywhere else on the strip: drag the playhead; hold still to go frame by frame.
      scrubPlayhead(x);
      clearTimer();
      timer.current = setTimeout(() => {
        const d = drag.current;
        if (d.moved || d.edge || dragMsRef.current === null) return;
        haptic('dragStart');
        drag.current = { ...d, x: d.lastX, ms: snapToFrame(dragMsRef.current), fine: true };
        setPlayFine(true);
        setPlayhead(snapToFrame(dragMsRef.current));
      }, LONG_PRESS_MS);
      return;
    }
    setHeld(edge);
    onScrubChange(edgeMs(edge));
    clearTimer();
    timer.current = setTimeout(() => {
      const d = drag.current;
      if (d.moved || !d.edge) return;
      haptic('dragStart');
      drag.current = { ...d, x: d.lastX, ms: edgeMs(d.edge), fine: true };
      onFineChange(d.edge);
    }, LONG_PRESS_MS);
  };

  const setPlayhead = (ms: number) => {
    dragMsRef.current = ms;
    setDragMs(ms);
    onScrubChange(ms);
  };

  const scrubPlayhead = (x: number) => {
    if (width <= 0) return;
    scrubbing.current = true;
    setPlayhead(Math.min(dur, Math.max(0, (x / width) * dur)));
  };

  const move = (e: GestureResponderEvent) => {
    const d = drag.current;
    const x = e.nativeEvent.locationX;
    if (!d.edge && scrubbing.current) {
      d.lastX = x;
      if (d.fine) {
        const ms = Math.min(dur, Math.max(0, snapToFrame(d.ms + ((x - d.x) / (width * zoom)) * dur)));
        if (dragMsRef.current !== null && frameNumber(ms) !== frameNumber(dragMsRef.current)) haptic('tick');
        setPlayhead(ms);
        return;
      }
      if (!d.moved && Math.abs(x - d.x) > MOVE_SLOP) {
        d.moved = true;
        clearTimer();
      }
      scrubPlayhead(x);
      return;
    }
    if (!d.edge || width <= 0) return;
    d.lastX = x;
    if (d.fine) {
      setEdge(d.edge, snapToFrame(d.ms + ((x - d.x) / (width * zoom)) * dur));
      return;
    }
    if (!d.moved && Math.abs(x - d.x) > MOVE_SLOP) {
      d.moved = true;
      clearTimer();
    }
    if (d.moved) setEdge(d.edge, d.ms + ((x - d.x) / width) * dur);
  };

  const release = (commit: boolean) => {
    clearTimer();
    // The sheet may have been dragged since the last layout.
    guardRemeasure();
    const d = drag.current;
    setHeld(null);
    snapped.current = false;
    const wasPlayhead = !d.edge && scrubbing.current;
    drag.current = { ...d, edge: null, fine: wasPlayhead ? false : d.fine };
    if (commit && scrubbing.current && dragMsRef.current !== null) {
      haptic('snap');
      onPark(dragMsRef.current);
    }
    scrubbing.current = false;
    dragMsRef.current = null;
    setDragMs(null);
    setPlayFine(false);
    if (!d.fine || wasPlayhead) onScrubChange(null);
  };

  const step = (dir: -1 | 1) => {
    if (!fine) return;
    setEdge(fine, snapToFrame(edgeMs(fine)) + dir * FRAME_MS);
  };

  const onLayout = (e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width);
    guardLayout();
  };

  let content: React.ReactNode = null;
  if (width > 0 && fine) {
    const contentW = width * zoom;
    const center = width / 2;
    const offset = center - (snapToFrame(shownMs(fine)) / dur) * contentW;
    content = (
      <>
        <ZoomedFrames thumbnails={thumbnails} width={width} contentW={contentW} offset={offset} durationMs={dur} />
        <View
          pointerEvents="none"
          style={[styles.dim, fine === 'start' ? { left: 0, width: center } : { left: center, right: 0 }]}
        />
        <View
          pointerEvents="none"
          style={[
            styles.selection,
            { borderColor: colors.accent },
            fine === 'start' ? { left: center, right: 0 } : { left: 0, width: center },
          ]}
        />
        <Grip held left={center - HANDLE / 2} ring />
      </>
    );
  } else if (width > 0 && playFine && dragMs !== null) {
    content = <PlayheadZoom thumbnails={thumbnails} width={width} contentW={width * zoom}
      durationMs={dur} startMs={startMs} endMs={endMs} atMs={dragMs} />;
  } else if (width > 0) {
    content = <RangeFrames thumbnails={thumbnails} width={width} durationMs={dur}
      startMs={startMs} endMs={endMs} playheadMs={dragMs ?? parkedMs ?? playheadMs}
      stopped={dragMs !== null || parkedMs !== null} held={held} />;
  }

  const stripHeight = fine || playFine ? height - TrimLayout.readoutHeight - Space.xxs : height;
  const startX = handleX(startMs);
  const endX = handleX(endMs);
  const innerWidth = endX - startX - HANDLE;
  const frameWindow = innerWidth >= TrimLayout.frameWidth
    ? { left: startX + HANDLE / 2, width: innerWidth }
    : { left: 0, width };
  const showFrames = frameSelection && !fine && !playFine && held === null && width > 0;
  const showCut = canTrim && !frameSelection && !fine && held === null && dragMs === null && parkedMs !== null && width > 0;

  return (
    <View style={styles.stack}>
      {fine ? (
        <FrameHead
          text={`${fine === 'start' ? 'Start' : 'Ende'} ${formatTime(shownMs(fine), 2)} · Bild ${frameNumber(shownMs(fine))}`}
        />
      ) : playFine ? (
        <FrameHead text={`${formatTime(dragMs ?? 0, 2)} · Bild ${frameNumber(dragMs ?? 0)}`} />
      ) : null}
      <View style={styles.row}>
        {fine ? <StepButton dir={-1} onPress={() => step(-1)} /> : null}
        <View style={styles.stripWrap}>
          <View
            ref={guardRef}
            onLayout={onLayout}
            style={[styles.strip, { height: stripHeight, backgroundColor: colors.thumb }]}
            accessibilityLabel="Ausschnitt"
            accessibilityHint="Griffe ziehen, lange halten für Bild für Bild. Weiße Linie ziehen oder halten, dann Anfang oder Ende setzen."
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            onResponderTerminationRequest={() => false}
            onResponderGrant={grant}
            onResponderMove={move}
            onResponderRelease={() => release(true)}
            onResponderTerminate={() => release(false)}
          >
            {content}
          </View>
          {showFrames ? (
            <View style={[styles.frameWindow, frameWindow]}>
              <FrameTimeline selection={frameSelection} />
            </View>
          ) : null}
          {!fine && held && width > 0 ? (
            <TrimTimeBubble ms={shownMs(held)} x={handleX(shownMs(held))} width={width} />
          ) : null}
          {showCut ? (
            <CutButtons
              x={((parkedMs ?? 0) / dur) * width}
              width={width}
              stripHeight={stripHeight}
              onCut={onCut}
            />
          ) : null}
        </View>
        {fine ? <StepButton dir={1} onPress={() => step(1)} /> : null}
      </View>
    </View>
  );
}
