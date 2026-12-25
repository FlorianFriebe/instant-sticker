/** Pieces of the trim filmstrip: thumbnail rows (also zoomed with frame ticks), handles and the ‹ › buttons. */
import type React from 'react';
import { Image, StyleSheet, type ViewStyle, View } from 'react-native';
import Animated, { type AnimatedStyle, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { Text } from '../../ui/Text';
import { CaretLeft, CaretRight } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Space, TrimLayout } from '../../../theme';
import { HANDLE, styles } from './trimStripStyles';
import { FRAME_MS, snapToFrame, type Edge } from './trimMath';

interface StripThumbsProps {
  thumbnails: string[];
  /** Width of the whole row (wider than the strip when zoomed). */
  width: number;
  left: number;
  /** Room kept free under the pictures (the sound track, #344). */
  trackInset?: AnimatedStyle<ViewStyle>;
}

/** The video thumbnails side by side, or one grey block while they load. */
function StripThumbs({ thumbnails, width, left, trackInset }: StripThumbsProps) {
  const { colors } = useTheme();
  return (
    <Animated.View pointerEvents="none" style={[styles.thumbs, { width, left }, trackInset]}>
      {thumbnails.length > 0 ? (
        thumbnails.map((uri, i) => (
          <Image key={`${uri}_${i}`} source={{ uri }} style={styles.thumb} resizeMode="cover" />
        ))
      ) : (
        <View style={[styles.thumb, { backgroundColor: colors.thumb }]} />
      )}
    </Animated.View>
  );
}

interface RangeFramesProps {
  thumbnails: string[];
  width: number;
  durationMs: number;
  startMs: number;
  endMs: number;
  playheadMs: number;
  stopped: boolean;
  held: Edge | null;
  /** Sound track under the pictures and whether the orange frame takes it in. */
  lane?: { linked: boolean; node?: React.ReactNode };
  soundTrackProgress: SharedValue<number>;
}

const SOUND_TRACK_INSET = TrimLayout.trackHeight + TrimLayout.trackGap;

/** Normal timeline with the shaded unselected area, grips and playhead. */
export function RangeFrames({ thumbnails, width, durationMs, startMs, endMs, playheadMs, stopped, held, lane, soundTrackProgress }: RangeFramesProps) {
  const { colors } = useTheme();
  const start = (startMs / durationMs) * width;
  const end = (endMs / durationMs) * width;
  const time = stopped ? playheadMs : Math.min(Math.max(playheadMs, startMs), endMs);
  const x = (time / durationMs) * width;
  const trackInset = useAnimatedStyle(() => ({ bottom: SOUND_TRACK_INSET * soundTrackProgress.get() }));
  const laneStyle = useAnimatedStyle(() => ({ opacity: soundTrackProgress.get() }));
  // Linked: one orange frame around pictures and sound; unlinked: only around the pictures.
  const framed = lane && !lane.linked ? { bottom: SOUND_TRACK_INSET } : null;
  return (
    <>
      <StripThumbs thumbnails={thumbnails} width={width} left={0} trackInset={trackInset} />
      {lane ? (
        <Animated.View pointerEvents="none" style={[styles.lane, { height: TrimLayout.trackHeight, backgroundColor: colors.control }, laneStyle]}>
          {lane.node}
        </Animated.View>
      ) : null}
      <View pointerEvents="none" style={[styles.dim, { left: 0, width: start }, framed]} />
      <View pointerEvents="none" style={[styles.dim, { left: end, right: 0 }, framed]} />
      <View pointerEvents="none" style={[styles.selection, { left: start, width: end - start, borderColor: colors.accent }, framed]} />
      <View pointerEvents="none" style={[styles.playhead, { left: x - 1.5 }]}>
        {stopped ? <View style={styles.playheadKnob} /> : null}
      </View>
      <Grip held={held === 'start'} left={Math.max(0, start - HANDLE / 2)} bottom={framed?.bottom} />
      <Grip held={held === 'end'} left={Math.min(width - HANDLE, end - HANDLE / 2)} bottom={framed?.bottom} />
    </>
  );
}

interface ZoomedFramesProps {
  thumbnails: string[];
  /** Visible strip width. */
  width: number;
  /** Zoomed row width (`width * zoom`). */
  contentW: number;
  /** Left of the zoomed row on the strip. */
  offset: number;
  durationMs: number;
}

/** Zoomed thumbnails with a white tick and number on every frame. */
export function ZoomedFrames({ thumbnails, width, contentW, offset, durationMs }: ZoomedFramesProps) {
  const framePx = (FRAME_MS / Math.max(1, durationMs)) * contentW;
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
  return (
    <>
      <StripThumbs thumbnails={thumbnails} width={contentW} left={offset} />
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {ticks}
      </View>
    </>
  );
}

interface PlayheadZoomProps extends Omit<ZoomedFramesProps, 'offset'> {
  startMs: number;
  endMs: number;
  atMs: number;
}

/** Centers the playhead on a zoomed timeline while the finger scrubs frame by frame. */
export function PlayheadZoom({ thumbnails, width, contentW, durationMs, startMs, endMs, atMs }: PlayheadZoomProps) {
  const offset = width / 2 - (atMs / durationMs) * contentW;
  const x = (ms: number) => Math.max(0, Math.min(width, offset + (ms / durationMs) * contentW));
  return (
    <>
      <ZoomedFrames thumbnails={thumbnails} width={width} contentW={contentW} offset={offset} durationMs={durationMs} />
      <View pointerEvents="none" style={[styles.dim, { left: 0, width: x(startMs) }]} />
      <View pointerEvents="none" style={[styles.dim, { left: x(endMs), right: 0 }]} />
      <View pointerEvents="none" style={[styles.playhead, styles.playheadHeld, { left: width / 2 - 2 }]}>
        <View style={styles.playheadKnob} />
      </View>
    </>
  );
}

interface GripProps {
  held: boolean;
  left: number;
  /** Ring around the handle in "Bild für Bild". */
  ring?: boolean;
  /** Ends this far above the strip's bottom (unlinked sound track below). */
  bottom?: number;
}

/** Orange start or end handle with two grip lines. */
export function Grip({ held, left, ring = false, bottom }: GripProps) {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      style={[
        styles.handle,
        { backgroundColor: colors.accent, left, width: HANDLE },
        bottom !== undefined ? { bottom } : null,
        held ? styles.handleHeld : null,
        ring ? styles.handleRing : null,
      ]}
    >
      <View style={styles.gripLine} />
      <View style={styles.gripLine} />
    </View>
  );
}

interface StepButtonProps {
  dir: -1 | 1;
  onPress: () => void;
}

/** ‹ or › beside the zoomed strip: one frame back or forward. */
export function StepButton({ dir, onPress }: StepButtonProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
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
}

interface EdgeZoomProps {
  thumbnails: string[];
  width: number;
  zoom: number;
  durationMs: number;
  /** Handle being set frame by frame, always in the middle. */
  edge: Edge;
  atMs: number;
}

/** Zoomed strip while a handle is set frame by frame. */
export function EdgeZoom({ thumbnails, width, zoom, durationMs, edge, atMs }: EdgeZoomProps) {
  const { colors } = useTheme();
  const contentW = width * zoom;
  const center = width / 2;
  const offset = center - (snapToFrame(atMs) / durationMs) * contentW;
  const before = { left: 0, width: center };
  const after = { left: center, right: 0 };
  return (
    <>
      <ZoomedFrames thumbnails={thumbnails} width={width} contentW={contentW} offset={offset} durationMs={durationMs} />
      <View pointerEvents="none" style={[styles.dim, edge === 'start' ? before : after]} />
      <View pointerEvents="none" style={[styles.selection, { borderColor: colors.accent }, edge === 'start' ? after : before]} />
      <Grip held left={center - HANDLE / 2} ring />
    </>
  );
}
