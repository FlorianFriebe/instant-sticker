/**
 * A sound track with handles of its own: under the pictures of "Trimmen" while the chain is open, and
 * alone under a still image. Dragging between the handles slides the sound, the card stays where it is.
 */
import { useEffect, useRef, useState } from 'react';
import { type GestureResponderEvent, StyleSheet, View } from 'react-native';
import { haptic } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Radii, TrimLayout } from '../../../theme';
import type { SoundInfo } from '../../../types';
import { ClipCard } from '../trim/ClipCard';
import { anchorOf, pointFrom, type TouchAnchor } from '../trim/trackTouch';
import { type Edge, FINE_DRAG, innerReach, LONG_PRESS_MS, pickEdge, snapToFrame } from '../trim/trimMath';
import type { SoundPlacement } from './soundTrackMath';
import { SoundWave } from './SoundWave';

interface SoundLaneProps {
  info: SoundInfo | null;
  placement: SoundPlacement;
  videoDurationMs: number;
  onSlide: (shiftMs: number) => void;
  onMoveEdge: (edge: Edge, ms: number) => void;
  /** Value a slide starts from: the sound's shift (video) or the window start (still image). */
  slideFrom?: number;
  /** Lane height; the video's sound track is TrimLayout.trackHeight. */
  height?: number;
  /** The only track (still image): sits in the flow. */
  standalone?: boolean;
  silent?: boolean;
  /** A tap without sliding. */
  onTap?: () => void;
  /** "Feinschnitt" is open, and the handle of this track it sets. */
  fine?: { open: boolean; edge: Edge | null };
  /** A handle was held, or tapped while "Feinschnitt" is open. */
  onFine?: (edge: Edge) => void;
  /** A handle is held (true) or let go. */
  onHold?: (edge: Edge | null) => void;
}

const MOVE_SLOP = 4;
const HANDLE = TrimLayout.handleWidth;

interface Drag extends TouchAnchor {
  edge: Edge | null;
  ms: number;
  moved: boolean;
  fine: boolean;
  /** Where the finger is counted from; moves to the finger when "Feinschnitt" starts under it. */
  fromX: number;
  lastX: number;
}

export function SoundLane({
  info, placement, videoDurationMs, onSlide, onMoveEdge, slideFrom, height = TrimLayout.trackHeight,
  standalone = false, silent = false, onTap, fine, onFine, onHold,
}: SoundLaneProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [held, setHeld] = useState<Edge | null>(null);
  const dur = Math.max(1, videoDurationMs);
  const drag = useRef<Drag | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => clearTimer, []);
  const toX = (ms: number) => (ms / dur) * width;
  const left = Math.max(0, toX(placement.fromMs));
  const right = Math.min(width, toX(placement.toMs));

  const grant = (e: GestureResponderEvent) => {
    const at = anchorOf(e);
    const edge = pickEdge(at.x, left, right, HANDLE, innerReach(right - left, HANDLE, TrimLayout.handleGrabInner), TrimLayout.handleGrabOuter);
    const ms = edge === 'start' ? placement.fromMs : edge === 'end' ? placement.toMs : slideFrom ?? placement.shiftMs;
    drag.current = { ...at, edge, ms, moved: false, fine: fine?.open === true && edge !== null, fromX: at.x, lastX: at.x };
    if (!edge) return;
    setHeld(edge);
    onHold?.(edge);
    if (fine?.open) onFine?.(edge);
    clearTimer();
    if (!onFine || fine?.open) return;
    timer.current = setTimeout(() => {
      const d = drag.current;
      if (!d || d.moved || !d.edge) return;
      haptic('dragStart');
      drag.current = { ...d, fine: true, fromX: d.lastX };
      onFine(d.edge);
    }, LONG_PRESS_MS);
  };
  const move = (e: GestureResponderEvent) => {
    const d = drag.current;
    if (!d) return;
    const { x } = pointFrom(d, e);
    const dx = x - d.fromX;
    d.lastX = x;
    if (!d.moved && Math.abs(dx) < MOVE_SLOP) return;
    if (!d.moved) {
      clearTimer();
      if (!d.fine) haptic('dragStart');
    }
    d.moved = true;
    const ms = d.ms + (dx / Math.max(1, width)) * dur * (d.fine ? FINE_DRAG : 1);
    if (d.edge) onMoveEdge(d.edge, d.fine ? snapToFrame(ms) : ms);
    else onSlide(ms);
  };
  const release = (commit: boolean) => {
    clearTimer();
    const d = drag.current;
    drag.current = null;
    setHeld(null);
    if (d?.edge) onHold?.(null);
    if (!commit || !d) return;
    if (d.moved) haptic('snap');
    else if (!d.edge) onTap?.();
  };

  const wave = (color: string) => (
    <SoundWave info={info} shiftMs={placement.shiftMs} videoDurationMs={dur} width={width} height={height} color={color} />
  );
  return (
    <View
      style={[styles.lane, standalone && styles.standalone, { height, backgroundColor: colors.control }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityLabel="Ton-Spur"
      accessibilityHint={standalone ? 'Ziehen verschiebt den Ausschnitt, die Griffe kürzen ihn.' : 'Ziehen verschiebt den Ton im Clip, die Griffe kürzen ihn.'}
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
          {wave(colors.handle)}
          <ClipCard left={left} width={right - left} height={height} muted={silent} active={held ?? fine?.edge ?? null}>
            <View style={[styles.wave, { left: -left, width }]}>{wave(colors.accentOn)}</View>
          </ClipCard>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  lane: { position: 'absolute', left: 0, right: 0, bottom: 0, borderRadius: Radii.control, overflow: 'hidden' },
  standalone: { position: 'relative' },
  wave: { position: 'absolute', top: 0, bottom: 0 },
});
