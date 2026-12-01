import React, { useRef, useState } from 'react';
import {
  GestureResponderEvent,
  Image,
  LayoutChangeEvent,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CaretLeft, CaretRight } from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../theme';

interface VideoTrimmerProps {
  durationMs: number;
  startMs: number;
  endMs: number;
  playheadMs?: number;
  thumbnails?: string[];
  onChangeRange: (startMs: number, endMs: number) => void;
  onScrubChange?: (scrubMs: number | null) => void;
}

const MAX_WA_DURATION_MS = 10_000;
const MIN_CLIP_DURATION_MS = 400;
const HANDLE_W = 20;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function fmtSec(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

export const VideoTrimmer: React.FC<VideoTrimmerProps> = ({
  durationMs,
  startMs,
  endMs,
  playheadMs,
  thumbnails = [],
  onChangeRange,
  onScrubChange,
}) => {
  const [barWidth, setBarWidth] = useState(0);
  const [draggingEdge, setDraggingEdge] = useState<'start' | 'end' | null>(null);
  const safeDuration = Math.max(MIN_CLIP_DURATION_MS, durationMs);

  const dragOriginRef = useRef({
    pageX: 0,
    startMs: 0,
    endMs: 0,
  });

  const onGrantStart = (evt: GestureResponderEvent) => {
    setDraggingEdge('start');
    dragOriginRef.current = {
      pageX: evt.nativeEvent.pageX,
      startMs,
      endMs,
    };
    onScrubChange?.(startMs);
  };

  const onGrantEnd = (evt: GestureResponderEvent) => {
    setDraggingEdge('end');
    dragOriginRef.current = {
      pageX: evt.nativeEvent.pageX,
      startMs,
      endMs,
    };
    onScrubChange?.(endMs);
  };

  const onMoveLeft = (evt: GestureResponderEvent) => {
    if (barWidth <= 0) return;
    const dx = evt.nativeEvent.pageX - dragOriginRef.current.pageX;
    const deltaMs = (dx / barWidth) * safeDuration;
    const origEnd = dragOriginRef.current.endMs;
    const minStart = Math.max(0, origEnd - MAX_WA_DURATION_MS);
    const maxStart = Math.max(0, origEnd - MIN_CLIP_DURATION_MS);
    const nextStart = clamp(
      dragOriginRef.current.startMs + deltaMs,
      minStart,
      maxStart
    );
    onChangeRange(nextStart, origEnd);
    onScrubChange?.(nextStart);
  };

  const onMoveRight = (evt: GestureResponderEvent) => {
    if (barWidth <= 0) return;
    const dx = evt.nativeEvent.pageX - dragOriginRef.current.pageX;
    const deltaMs = (dx / barWidth) * safeDuration;
    const origStart = dragOriginRef.current.startMs;
    const minEnd = Math.min(safeDuration, origStart + MIN_CLIP_DURATION_MS);
    const maxEnd = Math.min(safeDuration, origStart + MAX_WA_DURATION_MS);
    const nextEnd = clamp(
      dragOriginRef.current.endMs + deltaMs,
      minEnd,
      maxEnd
    );
    onChangeRange(origStart, nextEnd);
    onScrubChange?.(nextEnd);
  };

  const onReleaseEdge = () => {
    setDraggingEdge(null);
    onScrubChange?.(null);
  };

  const onLayout = (e: LayoutChangeEvent) => {
    setBarWidth(e.nativeEvent.layout.width);
  };

  const leftPct = clamp(startMs / safeDuration, 0, 1);
  const rightPct = clamp(endMs / safeDuration, 0, 1);
  const clipLenMs = Math.max(0, endMs - startMs);

  const leftPx = leftPct * barWidth;
  const rightPx = rightPct * barWidth;
  const selW = Math.max(HANDLE_W * 2, rightPx - leftPx);

  const activePlayheadMs =
    draggingEdge === 'start'
      ? startMs
      : draggingEdge === 'end'
      ? endMs
      : playheadMs ?? startMs;
  const playheadPct = clamp(activePlayheadMs / safeDuration, 0, 1);

  return (
    <View style={styles.container}>
      {/* Clear Start / Duration / End Legend */}
      <View style={styles.headerRow}>
        <View style={styles.edgePill}>
          <Text style={styles.edgeLabel}>Start</Text>
          <Text
            style={[
              styles.edgeVal,
              draggingEdge === 'start' && styles.edgeValActive,
            ]}
          >
            {fmtSec(startMs)}
          </Text>
        </View>

        <View style={styles.durPill}>
          <Text style={styles.durText}>
            {fmtSec(clipLenMs)} / max 10s
          </Text>
        </View>

        <View style={styles.edgePill}>
          <Text style={styles.edgeLabel}>Ende</Text>
          <Text
            style={[
              styles.edgeVal,
              draggingEdge === 'end' && styles.edgeValActive,
            ]}
          >
            {fmtSec(endMs)}
          </Text>
        </View>
      </View>

      {/* Visual Filmstrip Timeline */}
      <View style={styles.stripOuter} onLayout={onLayout}>
        {/* Filmstrip Thumbnails */}
        <View style={styles.thumbRow}>
          {thumbnails.length > 0 ? (
            thumbnails.map((uri, i) => (
              <Image
                key={`${uri}_${i}`}
                source={{ uri }}
                style={styles.thumbFrame}
                resizeMode="cover"
              />
            ))
          ) : (
            <View style={styles.thumbPlaceholder} />
          )}
        </View>

        {barWidth > 0 && (
          <>
            {/* Dimmed cut-off area before Start */}
            <View
              pointerEvents="none"
              style={[styles.dimMask, { left: 0, width: Math.max(0, leftPx) }]}
            />

            {/* Dimmed cut-off area after End */}
            <View
              pointerEvents="none"
              style={[
                styles.dimMask,
                {
                  left: rightPx,
                  width: Math.max(0, barWidth - rightPx),
                },
              ]}
            />

            {/* Active Selection Border (top & bottom) */}
            <View
              pointerEvents="none"
              style={[
                styles.selectionFrame,
                {
                  left: leftPx,
                  width: selW,
                },
              ]}
            />

            {/* Live White Playhead */}
            <View
              pointerEvents="none"
              style={[
                styles.playhead,
                { left: clamp(playheadPct * barWidth - 1.5, 0, barWidth - 3) },
              ]}
            />

            {/* Left (Start) Handle */}
            <View
              style={[
                styles.handle,
                styles.handleLeft,
                { left: clamp(leftPx - HANDLE_W / 2, 0, barWidth - HANDLE_W) },
                draggingEdge === 'start' && styles.handleDragging,
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 14, right: 10 }}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderGrant={onGrantStart}
              onResponderMove={onMoveLeft}
              onResponderRelease={onReleaseEdge}
              onResponderTerminate={onReleaseEdge}
            >
              <CaretLeft size={14} color={Colors.accentOn} weight="bold" />
            </View>

            {/* Right (End) Handle */}
            <View
              style={[
                styles.handle,
                styles.handleRight,
                { left: clamp(rightPx - HANDLE_W / 2, 0, barWidth - HANDLE_W) },
                draggingEdge === 'end' && styles.handleDragging,
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 14 }}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderGrant={onGrantEnd}
              onResponderMove={onMoveRight}
              onResponderRelease={onReleaseEdge}
              onResponderTerminate={onReleaseEdge}
            >
              <CaretRight size={14} color={Colors.accentOn} weight="bold" />
            </View>
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.bg,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: Space.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Space.sm,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  edgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  edgeLabel: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  edgeVal: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    fontVariant: ['tabular-nums'],
  },
  edgeValActive: {
    color: Colors.accent,
  },
  durPill: {
    backgroundColor: Colors.accentSurface,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    paddingHorizontal: Space.sm,
    paddingVertical: 2,
    borderRadius: Radii.pill,
  },
  durText: {
    color: Colors.accent,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    fontVariant: ['tabular-nums'],
  },
  stripOuter: {
    height: 48,
    borderRadius: Radii.sm,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: Colors.elevated,
  },
  thumbRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  thumbFrame: {
    flex: 1,
    height: '100%',
  },
  thumbPlaceholder: {
    flex: 1,
    backgroundColor: Colors.elevated,
  },
  dimMask: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: Colors.overlay,
  },
  selectionFrame: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderTopWidth: 2.5,
    borderBottomWidth: 2.5,
    borderColor: Colors.accent,
  },
  playhead: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: Colors.white,
    borderRadius: 1.5,
    shadowColor: Colors.black,
    shadowOpacity: 0.7,
    shadowRadius: 2,
    elevation: 4,
  },
  handle: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: HANDLE_W,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
  handleLeft: {
    borderTopLeftRadius: 6,
    borderBottomLeftRadius: 6,
  },
  handleRight: {
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
  },
  handleDragging: {
    backgroundColor: Colors.accentActive,
  },
});
