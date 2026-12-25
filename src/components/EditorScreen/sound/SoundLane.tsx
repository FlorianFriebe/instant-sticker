/**
 * The sound track under the filmstrip (#344): the waveform lined up with the pictures, and, when
 * the chain is open, dark handles of its own and sliding with the finger.
 */
import { useRef, useState } from 'react';
import { type GestureResponderEvent, StyleSheet, View } from 'react-native';
import { haptic } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, TrimLayout } from '../../../theme';
import type { SoundInfo } from '../../../types';
import { Text } from '../../ui/Text';
import { pickEdge } from '../trim/trimMath';
import { waveBars, type SoundPlacement } from './soundTrackMath';

interface SoundWaveProps {
  info: SoundInfo | null;
  shiftMs: number;
  videoDurationMs: number;
  width: number;
  height: number;
  /** Ms of the video that sound (bright bars); the rest is dimmed. */
  activeFromMs: number;
  activeToMs: number;
  /** Speaker off: all bars grey. */
  silent?: boolean;
}

/** Orange waveform bars; "Kein Ton" when there is none. */
export function SoundWave({ info, shiftMs, videoDurationMs, width, height, activeFromMs, activeToMs, silent = false }: SoundWaveProps) {
  const { colors } = useTheme();
  if (!info?.hasSound) {
    return (
      <View style={styles.empty}>
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Kein Ton</Text>
      </View>
    );
  }
  const pxPerMs = width / Math.max(1, videoDurationMs);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {waveBars(info.peaks, info.durationMs, shiftMs, videoDurationMs, width).map((bar, i) => {
        const mid = bar.left / pxPerMs;
        const on = !silent && mid >= activeFromMs && mid <= activeToMs;
        const h = Math.max(2, bar.peak * (height - 8));
        return (
          <View key={i} style={[styles.bar, {
            left: bar.left, width: bar.width, height: h, top: (height - h) / 2,
            backgroundColor: on ? colors.accent : colors.textSecondary,
          }]} />
        );
      })}
    </View>
  );
}

interface SoundLaneProps {
  info: SoundInfo | null;
  placement: SoundPlacement;
  videoDurationMs: number;
  onSlide: (shiftMs: number) => void;
  onMoveEdge: (edge: 'start' | 'end', ms: number) => void;
  /** Value a slide starts from: the sound's shift (video) or the window start (still image). */
  slideFrom?: number;
  /** Lane height; the video's sound track is TrimLayout.trackHeight. */
  height?: number;
  /** The only track (still image): sits in the flow, with the orange handles of the picture track. */
  standalone?: boolean;
  silent?: boolean;
  /** A tap without sliding. */
  onTap?: () => void;
}

const MOVE_SLOP = 4;

/** Unlinked sound: own dark handles and sliding; sits over the lower part of the strip. */
export function SoundLane({ info, placement, videoDurationMs, onSlide, onMoveEdge, slideFrom, height = TrimLayout.trackHeight, standalone = false, silent, onTap }: SoundLaneProps) {
  const { colors } = useTheme();
  const frame = standalone ? colors.accent : colors.controlOn;
  const [width, setWidth] = useState(0);
  const dur = Math.max(1, videoDurationMs);
  const drag = useRef<{ edge: 'start' | 'end' | null; x: number; ms: number; moved: boolean }>({ edge: null, x: 0, ms: 0, moved: false });
  const toX = (ms: number) => (ms / dur) * width;
  const handle = TrimLayout.handleWidth;
  const startX = Math.max(0, toX(placement.fromMs) - handle / 2);
  const endX = Math.min(width - handle, toX(placement.toMs) - handle / 2);

  const grant = (e: GestureResponderEvent) => {
    const x = e.nativeEvent.locationX;
    const edge = pickEdge(x, toX(placement.fromMs), toX(placement.toMs), handle,
      TrimLayout.handleGrabInner, TrimLayout.handleGrabOuter);
    drag.current = { edge, x, ms: edge === 'start' ? placement.fromMs : edge === 'end' ? placement.toMs : slideFrom ?? placement.shiftMs, moved: false };
  };
  const move = (e: GestureResponderEvent) => {
    const d = drag.current;
    const dx = e.nativeEvent.locationX - d.x;
    if (!d.moved && Math.abs(dx) < MOVE_SLOP) return;
    if (!d.moved) haptic('dragStart');
    d.moved = true;
    const ms = d.ms + (dx / Math.max(1, width)) * dur;
    if (d.edge) onMoveEdge(d.edge, ms);
    else onSlide(ms);
  };

  return (
    <View
      style={[styles.lane, standalone && styles.standalone, { height, backgroundColor: colors.control }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityLabel="Ton-Spur"
      accessibilityHint={standalone ? 'Ziehen verschiebt den Ausschnitt, die Griffe kürzen ihn.' : 'Ziehen verschiebt den Ton, dunkle Griffe kürzen ihn.'}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={grant}
      onResponderMove={move}
      onResponderRelease={() => { if (drag.current.moved) haptic('snap'); else onTap?.(); }}
    >
      {width > 0 ? (
        <>
          <SoundWave info={info} shiftMs={placement.shiftMs} videoDurationMs={dur} width={width}
            height={height} activeFromMs={placement.fromMs} activeToMs={placement.toMs} silent={silent} />
          <View pointerEvents="none" style={[styles.window, { left: startX, width: Math.max(0, endX - startX + handle), borderColor: frame }]} />
          <View pointerEvents="none" style={[styles.handle, { left: startX, backgroundColor: frame }]} />
          <View pointerEvents="none" style={[styles.handle, { left: endX, backgroundColor: frame }]} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  lane: { position: 'absolute', left: 0, right: 0, bottom: 0, borderRadius: Radii.md, overflow: 'hidden' },
  standalone: { position: 'relative' },
  bar: { position: 'absolute', borderRadius: Radii.hair },
  empty: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  window: { position: 'absolute', top: 0, bottom: 0, borderTopWidth: 3, borderBottomWidth: 3 },
  handle: { position: 'absolute', top: 0, bottom: 0, width: TrimLayout.handleWidth, borderRadius: Radii.sm },
});
