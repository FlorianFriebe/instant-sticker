import React, { useRef, useState } from 'react';
import {
  GestureResponderEvent,
  LayoutChangeEvent,
  StyleSheet,
  Text,
  View,
} from 'react-native';

interface VideoTrimmerProps {
  durationMs: number;
  startMs: number;
  endMs: number;
  onChangeRange: (startMs: number, endMs: number) => void;
}

const MAX_WA_DURATION_MS = 10_000;
const MIN_CLIP_DURATION_MS = 400;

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
  onChangeRange,
}) => {
  const [barWidth, setBarWidth] = useState(0);
  const safeDuration = Math.max(MIN_CLIP_DURATION_MS, durationMs);

  const dragOriginRef = useRef({
    pageX: 0,
    startMs: 0,
    endMs: 0,
  });

  const onGrantThumb = (evt: GestureResponderEvent) => {
    dragOriginRef.current = {
      pageX: evt.nativeEvent.pageX,
      startMs,
      endMs,
    };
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
  };

  const onLayout = (e: LayoutChangeEvent) => {
    setBarWidth(e.nativeEvent.layout.width);
  };

  const leftPct = clamp(startMs / safeDuration, 0, 1);
  const rightPct = clamp(endMs / safeDuration, 0, 1);
  const clipLenMs = Math.max(0, endMs - startMs);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>
          Ausschnitt: {fmtSec(startMs)} – {fmtSec(endMs)}
        </Text>
        <Text style={styles.badge}>
          {fmtSec(clipLenMs)} · max. 10s
        </Text>
      </View>

      <View style={styles.trackOuter} onLayout={onLayout}>
        <View style={styles.trackBg} />
        {barWidth > 0 && (
          <>
            <View
              style={[
                styles.activeRange,
                {
                  left: leftPct * barWidth,
                  width: Math.max(12, (rightPct - leftPct) * barWidth),
                },
              ]}
            />
            <View
              style={[
                styles.thumb,
                { left: clamp(leftPct * barWidth - 11, -4, barWidth - 18) },
              ]}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderGrant={onGrantThumb}
              onResponderMove={onMoveLeft}
            >
              <View style={styles.thumbGrip} />
            </View>
            <View
              style={[
                styles.thumb,
                { left: clamp(rightPct * barWidth - 11, -4, barWidth - 18) },
              ]}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderGrant={onGrantThumb}
              onResponderMove={onMoveRight}
            >
              <View style={styles.thumbGrip} />
            </View>
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#151B23',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#242E3B',
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    color: '#F0F4F8',
    fontSize: 12,
    fontWeight: '700',
  },
  badge: {
    color: '#25D366',
    fontSize: 11,
    fontWeight: '600',
  },
  trackOuter: {
    height: 30,
    justifyContent: 'center',
    position: 'relative',
  },
  trackBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#273240',
  },
  activeRange: {
    position: 'absolute',
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(37, 211, 102, 0.45)',
    borderWidth: 1,
    borderColor: '#25D366',
  },
  thumb: {
    position: 'absolute',
    width: 22,
    height: 28,
    borderRadius: 7,
    backgroundColor: '#25D366',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  thumbGrip: {
    width: 3,
    height: 12,
    borderRadius: 2,
    backgroundColor: '#082012',
  },
});
