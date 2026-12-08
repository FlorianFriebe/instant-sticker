import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Image, type GestureResponderEvent, type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { CaretLeft, CaretRight, MagnifyingGlassPlus } from '../../../icons';
import { haptic, PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Motion, Space } from '../../../theme';
import { HANDLE, styles } from './trimStripStyles';
import { formatTime } from '../crop/editorFormat';
import { type Edge, FRAME_MS, fineZoom, frameNumber, moveEdge, pickEdge, snapToFrame, snapToPlayhead } from './trimMath';
import { TrimLengthRow, TrimTimeBubble } from './TrimReadout';
import { useBackGestureGuard } from './useBackGestureGuard';

export type TrimEdge = Edge;

interface TrimStripProps {
  durationMs: number;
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
}

const STRIP = 56;
const FINE_STRIP = 64;
/** How far a handle reaches towards the clip (inner) and towards the screen edge (outer). */
const GRAB_INNER = 28;
const GRAB_OUTER = 8;
const MOVE_SLOP = 6;
const LONG_PRESS_MS = 350;

/**
 * Filmstrip with orange start and end handles. Holding a handle still for a
 * moment zooms the strip in so the handle moves frame by frame; ‹ › then step
 * single frames until "Fertig".
 */
export function TrimStrip({
  durationMs,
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
}: TrimStripProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const { ref: guardRef, onLayout: guardLayout, remeasure: guardRemeasure } = useBackGestureGuard();
  const [held, setHeld] = useState<Edge | null>(null);
  /** Playhead under the finger while it is dragged. */
  const [dragMs, setDragMs] = useState<number | null>(null);
  const snapped = useRef(false);
  const scrubbing = useRef(false);
  const dur = Math.max(1, durationMs);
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

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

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
    const edge = pickEdge(x, handleX(range.current.startMs), handleX(range.current.endMs), HANDLE, GRAB_INNER, GRAB_OUTER);
    drag.current = { edge, x, ms: edge ? edgeMs(edge) : 0, lastX: x, moved: false, fine: false };
    if (!edge) {
      // Anywhere else on the strip: drag the playhead.
      scrubPlayhead(x);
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

  const scrubPlayhead = (x: number) => {
    if (width <= 0) return;
    const ms = Math.min(dur, Math.max(0, (x / width) * dur));
    scrubbing.current = true;
    setDragMs(ms);
    onScrubChange(ms);
  };

  const move = (e: GestureResponderEvent) => {
    const d = drag.current;
    const x = e.nativeEvent.locationX;
    if (!d.edge && !d.fine && scrubbing.current) {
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

  const release = () => {
    clearTimer();
    // The sheet may have been dragged since the last layout.
    guardRemeasure();
    const d = drag.current;
    setHeld(null);
    snapped.current = false;
    drag.current = { ...d, edge: null };
    if (scrubbing.current && dragMs !== null) {
      haptic('snap');
      onPark(dragMs);
    }
    scrubbing.current = false;
    setDragMs(null);
    if (!d.fine) onScrubChange(null);
  };

  const step = (dir: -1 | 1) => {
    if (!fine) return;
    setEdge(fine, snapToFrame(edgeMs(fine)) + dir * FRAME_MS);
  };

  const onLayout = (e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width);
    guardLayout();
  };

  const thumbs = (w: number, left: number) => (
    <View pointerEvents="none" style={[styles.thumbs, { width: w, left }]}>
      {thumbnails.length > 0 ? (
        thumbnails.map((uri, i) => <Image key={`${uri}_${i}`} source={{ uri }} style={styles.thumb} resizeMode="cover" />)
      ) : (
        <View style={[styles.thumb, { backgroundColor: colors.thumb }]} />
      )}
    </View>
  );

  const grip = (on: boolean, style: object, ring = false) => (
    <View
      pointerEvents="none"
      style={[styles.handle, { backgroundColor: colors.accent }, on ? styles.handleHeld : null, ring ? styles.handleRing : null, style]}
    >
      <View style={styles.gripLine} />
      <View style={styles.gripLine} />
    </View>
  );

  let content: React.ReactNode = null;
  if (width > 0 && fine) {
    const contentW = width * zoom;
    const center = width / 2;
    const at = snapToFrame(shownMs(fine));
    const offset = center - (at / dur) * contentW;
    const framePx = (FRAME_MS / dur) * contentW;
    const first = Math.max(0, Math.ceil(-offset / framePx));
    const last = Math.floor((width - offset) / framePx);
    const ticks = [];
    for (let k = first; k <= last && ticks.length < 200; k++) {
      ticks.push(<View key={`t${k}`} style={[styles.frameTick, { left: offset + k * framePx - 1 }]} />);
      ticks.push(
        <Text key={`n${k}`} style={[styles.frameNumber, { left: offset + k * framePx + Space.xs }]}>
          {k + 1}
        </Text>
      );
    }
    content = (
      <>
        {thumbs(contentW, offset)}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>{ticks}</View>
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
        {grip(true, { left: center - HANDLE / 2 }, true)}
      </>
    );
  } else if (width > 0) {
    const sx = (startMs / dur) * width;
    const ex = (endMs / dur) * width;
    const shownPlayhead = dragMs ?? parkedMs ?? Math.min(Math.max(playheadMs, startMs), endMs);
    const px = (shownPlayhead / dur) * width;
    const stopped = dragMs !== null || parkedMs !== null;
    content = (
      <>
        {thumbs(width, 0)}
        <View pointerEvents="none" style={[styles.dim, { left: 0, width: sx }]} />
        <View pointerEvents="none" style={[styles.dim, { left: ex, right: 0 }]} />
        <View pointerEvents="none" style={[styles.selection, { left: sx, width: ex - sx, borderColor: colors.accent }]} />
        <View pointerEvents="none" style={[styles.playhead, { left: px - 1.5 }]}>
          {stopped ? <View style={styles.playheadKnob} /> : null}
        </View>
        {grip(held === 'start', { left: Math.max(0, sx - HANDLE / 2) })}
        {grip(held === 'end', { left: Math.min(width - HANDLE, ex - HANDLE / 2) })}
      </>
    );
  }

  const stepButton = (dir: -1 | 1) => (
    <PressableScale
      onPress={() => step(dir)}
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? 'Ein Bild zurück' : 'Ein Bild vor'}
      style={[styles.step, { backgroundColor: colors.segment }]}
    >
      {dir < 0 ? (
        <CaretLeft size={18} color={colors.textPrimary} weight="bold" />
      ) : (
        <CaretRight size={18} color={colors.textPrimary} weight="bold" />
      )}
    </PressableScale>
  );

  return (
    <View style={styles.stack}>
      {fine ? (
        <View style={styles.head}>
          <View style={styles.headLeft}>
            <MagnifyingGlassPlus size={14} color={colors.accent} weight="bold" />
            <Text style={[styles.headAccent, { color: colors.accent }]}>Bild für Bild</Text>
          </View>
          <Text style={[styles.headValue, { color: colors.textPrimary }]}>
            {`${fine === 'start' ? 'Start' : 'Ende'} ${formatTime(shownMs(fine), 2)} · Bild ${frameNumber(shownMs(fine))}`}
          </Text>
        </View>
      ) : null}
      <View style={styles.row}>
        {fine ? stepButton(-1) : null}
        <View style={styles.stripWrap}>
          <View
            ref={guardRef}
            onLayout={onLayout}
            style={[styles.strip, { height: fine ? FINE_STRIP : STRIP, backgroundColor: colors.thumb }]}
            accessibilityLabel="Ausschnitt"
            accessibilityHint="Griffe ziehen, lange halten für Bild für Bild. Daneben ziehen bewegt die Abspielposition."
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            onResponderTerminationRequest={() => false}
            onResponderGrant={grant}
            onResponderMove={move}
            onResponderRelease={release}
            onResponderTerminate={release}
          >
            {content}
          </View>
          {!fine && held && width > 0 ? <TrimTimeBubble ms={shownMs(held)} x={handleX(shownMs(held))} width={width} /> : null}
        </View>
        {fine ? stepButton(1) : null}
      </View>
      {!fine ? <TrimLengthRow startMs={startMs} endMs={endMs} /> : null}
    </View>
  );
}
