/**
 * The pictures of "Trimmen" with the white handles of the clip and, while the chain is closed, the sound in
 * the same card. Holding a handle opens "Feinschnitt" on the same screen; dragging anywhere else moves the
 * white line, and letting go leaves it there.
 */
import type React from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type GestureResponderEvent, type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { haptic } from '../../../motion';
import { Motion, TrimLayout } from '../../../theme';
import { PlayLine } from './ClipCard';
import { RangeFrames, type StripSound } from './StripFrames';
import { anchorOf, pointFrom, type TouchAnchor } from './trackTouch';
import {
  type Edge, FINE_DRAG, frameNumber, innerReach, LONG_PRESS_MS, MIN_CLIP_MS, moveEdge, pickEdge, snapToFrame, snapToPlayhead,
} from './trimMath';
import { useBackGestureGuard } from './useBackGestureGuard';

interface TrimStripProps {
  durationMs: number;
  height: number;
  startMs: number;
  endMs: number;
  playheadMs: number;
  thumbnails: string[];
  onChangeRange: (startMs: number, endMs: number) => void;
  /** Time the canvas should show while a handle is held (null = play normally). */
  onScrubChange: (ms: number | null) => void;
  /** "Feinschnitt" is open, and the handle of the clip it sets (null = one of the sound's). */
  fine: { open: boolean; edge: Edge | null };
  /** A handle was held, or tapped while "Feinschnitt" is open; null = the finger went elsewhere. */
  onFineChange: (edge: Edge | null) => void;
  /** Playhead the user stopped or dragged (null while playing); handles snap onto it. */
  parkedMs: number | null;
  /** Dragging the white line leaves it where the finger lets go. */
  onPark: (ms: number) => void;
  /** Linked sound in the lower row, or null. */
  sound: StripSound | null;
  /** The lower row belongs to something else: the card only takes in the pictures. */
  pictureOnly: boolean;
  /** Another track's handle is held: no white line. */
  hideLine: boolean;
  /** A tap on a track (not a drag): its settings show under the timeline. */
  onSelectTrack: (track: TimelineTrack) => void;
  /** What lies in the lower row instead of the linked sound, under the white line. */
  children?: React.ReactNode;
}

/** The two tracks of the timeline. */
export type TimelineTrack = 'picture' | 'sound';

const MOVE_SLOP = 6;
const HANDLE = TrimLayout.handleWidth;

interface Drag extends TouchAnchor {
  /** Handle under the finger; null = the white line. */
  edge: Edge | null;
  /** Its time when the finger is counted from `fromX`. */
  ms: number;
  fromX: number;
  lastX: number;
  moved: boolean;
  /** Frame by frame: the handle or line follows more slowly. */
  fine: boolean;
  /** Touched the sound track: a tap selects it, only a drag moves the line. */
  onLane: boolean;
}

export function TrimStrip({
  durationMs, height, startMs, endMs, playheadMs, thumbnails, onChangeRange, onScrubChange, fine, onFineChange,
  parkedMs, onPark, sound, pictureOnly, hideLine, onSelectTrack, children,
}: TrimStripProps) {
  const [width, setWidth] = useState(0);
  const { ref: guardRef, onLayout: guardLayout, remeasure: guardRemeasure } = useBackGestureGuard();
  const [held, setHeld] = useState<Edge | null>(null);
  /** The white line under the finger while it is dragged. */
  const [lineMs, setLineMs] = useState<number | null>(null);
  const line = useRef<number | null>(null);
  const snapped = useRef(false);
  const drag = useRef<Drag | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dur = Math.max(1, durationMs);
  const canTrim = durationMs > MIN_CLIP_MS;
  /** Latest range, for gesture handlers (may be ahead of the props). */
  const range = useRef({ startMs, endMs });
  useLayoutEffect(() => { range.current = { startMs, endMs }; }, [startMs, endMs]);

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => clearTimer, []);
  const edgeMs = (edge: Edge) => (edge === 'start' ? range.current.startMs : range.current.endMs);

  const setEdge = (d: Drag, edge: Edge, raw: number) => {
    const { startMs: s, endMs: e } = range.current;
    const ms = d.fine ? snapToFrame(raw) : snapToPlayhead(raw, parkedMs, Motion.trimSnapMs);
    const onLine = !d.fine && parkedMs !== null && ms === parkedMs;
    if (onLine && !snapped.current) haptic('snap');
    snapped.current = onLine;
    const [ns, ne] = moveEdge(edge, ms, s, e, dur);
    const next = edge === 'start' ? ns : ne;
    if (d.fine && frameNumber(next) !== frameNumber(edgeMs(edge))) haptic('tick');
    range.current = { startMs: ns, endMs: ne };
    onChangeRange(ns, ne);
    onScrubChange(next);
  };
  const setLine = (ms: number) => {
    line.current = Math.min(dur, Math.max(0, ms));
    setLineMs(line.current);
    onScrubChange(line.current);
  };
  const lineAt = (x: number) => { if (width > 0) setLine((x / width) * dur); };

  /** The finger rests: whatever it holds goes on frame by frame. */
  const holdStill = () => {
    const d = drag.current;
    if (!d || d.moved || d.fine) return;
    haptic('dragStart');
    drag.current = { ...d, fine: true, fromX: d.lastX, ms: d.edge ? edgeMs(d.edge) : snapToFrame(line.current ?? 0) };
    if (d.edge) onFineChange(d.edge);
  };

  const grant = (e: GestureResponderEvent) => {
    const at = anchorOf(e);
    const left = (range.current.startMs / dur) * width;
    const right = (range.current.endMs / dur) * width;
    const edge = canTrim ? pickEdge(at.x, left, right, HANDLE,
      innerReach(right - left, HANDLE, TrimLayout.handleGrabInner), TrimLayout.handleGrabOuter) : null;
    const onLane = !edge && height > TrimLayout.trackHeight && at.y > TrimLayout.trackHeight;
    drag.current = { ...at, edge, ms: edge ? edgeMs(edge) : 0, fromX: at.x, lastX: at.x, moved: false, fine: fine.open && edge !== null, onLane };
    if (edge) {
      setHeld(edge);
      if (fine.open) onFineChange(edge);
      onScrubChange(edgeMs(edge));
    } else {
      if (fine.open) onFineChange(null);
      if (onLane) return;
      lineAt(at.x);
    }
    clearTimer();
    timer.current = setTimeout(holdStill, LONG_PRESS_MS);
  };

  const move = (e: GestureResponderEvent) => {
    const d = drag.current;
    if (!d || width <= 0) return;
    const { x } = pointFrom(d, e);
    d.lastX = x;
    if (!d.moved) {
      if (Math.abs(x - d.fromX) <= MOVE_SLOP) return;
      d.moved = true;
      d.onLane = false;
      clearTimer();
    }
    const ms = d.ms + ((x - d.fromX) / width) * dur * (d.fine ? FINE_DRAG : 1);
    if (d.edge) setEdge(d, d.edge, ms);
    else if (d.fine) {
      const next = snapToFrame(ms);
      if (line.current !== null && frameNumber(next) !== frameNumber(line.current)) haptic('tick');
      setLine(next);
    } else lineAt(x);
  };

  const release = (commit: boolean) => {
    clearTimer();
    // The sheet may have been dragged since the last layout.
    guardRemeasure();
    const d = drag.current;
    const stopped = line.current;
    drag.current = null;
    line.current = null;
    snapped.current = false;
    setHeld(null);
    setLineMs(null);
    if (!d) return;
    if (d.onLane) {
      if (commit) onSelectTrack('sound');
      return;
    }
    if (d.edge) {
      if (!d.fine) onScrubChange(null);
      return;
    }
    if (commit && !d.moved && !d.fine) onSelectTrack('picture');
    if (commit && stopped !== null) {
      haptic('snap');
      onPark(stopped);
    }
    onScrubChange(null);
  };

  const onLayout = (e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width);
    guardLayout();
  };
  const active = held ?? fine.edge;
  /** Running, the line stays inside the clip; stopped or dragged it may stand anywhere. */
  const lineTime = lineMs ?? parkedMs ?? Math.min(Math.max(playheadMs, startMs), endMs);

  return (
    <View
      ref={guardRef}
      onLayout={onLayout}
      style={[styles.strip, { height }]}
      accessibilityLabel="Ausschnitt"
      accessibilityHint="Griffe ziehen, lange halten für den Feinschnitt. Tippen setzt die weiße Linie, dann Anfang oder Ende hierher."
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={grant}
      onResponderMove={move}
      onResponderRelease={() => release(true)}
      onResponderTerminate={() => release(false)}
    >
      {width > 0 ? (
        <>
          <RangeFrames thumbnails={thumbnails} width={width} height={height} durationMs={dur} startMs={startMs} endMs={endMs}
            active={active} sound={sound} pictureOnly={pictureOnly} />
          {children}
          {hideLine || active !== null || fine.open ? null : <PlayLine x={(lineTime / dur) * width} />}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { overflow: 'hidden' },
});
