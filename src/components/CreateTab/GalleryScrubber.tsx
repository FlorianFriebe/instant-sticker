/** Draggable vertical scroll thumb matching the native gallery pill scrubber (auto-fades when idle). */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { Text } from '../ui/Text';
import { scrubFraction } from './galleryScrub';

/** Matches GalleryMonthScrubberView.kt: 24×44 dp pill with 4×26 dp centered bar and 44 dp hit zone. */
const PILL_W = 24;
const PILL_H = 44;
const BAR_W = 4;
const BAR_H = 26;
const HIT_W = 44;
const HIT_H = 64;
const LABEL_W = 150;
const HIDE_DELAY_MS = 1200;
const FADE_OUT_MS = 240;

interface GalleryScrubberProps {
  scrollY: SharedValue<number>;
  maxScroll: number;
  /** Where the track starts (e.g. below the pack header or gallery filters). */
  top: number;
  /** Height of the track (from `top` to above the bottom nav). */
  trackHeight: number;
  /** Optional label shown in the floating pill while dragging (e.g. month). */
  labelAt?: (offset: number) => string | null;
  accessibilityLabel?: string;
  /** Kept for compatibility; hit area only captures touches while visible. */
  compact?: boolean;
  onScrollTo: (offset: number) => void;
}

export const GalleryScrubber: React.FC<GalleryScrubberProps> = ({
  scrollY,
  maxScroll,
  top,
  trackHeight,
  labelAt,
  onScrollTo,
  accessibilityLabel = 'Schnell scrollen',
}) => {
  const { colors } = useTheme();
  const [label, setLabel] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const opacity = useSharedValue(0);
  const dragging = useSharedValue(false);
  const dragFraction = useSharedValue(0);
  const dragStartTop = useSharedValue(0);
  const lastSentOffset = useSharedValue(-1);
  const draggingRef = useRef(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const room = Math.max(0, trackHeight - HIT_H);
  const maxScrollSV = useSharedValue(maxScroll);
  const roomSV = useSharedValue(room);

  useEffect(() => {
    maxScrollSV.set(maxScroll);
    roomSV.set(room);
  }, [maxScroll, room, maxScrollSV, roomSV]);

  const scheduleHide = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (draggingRef.current) return;
      opacity.set(withTiming(0, { duration: FADE_OUT_MS }));
      setVisible(false);
    }, HIDE_DELAY_MS);
  }, [opacity]);

  const reveal = useCallback(() => {
    setVisible(true);
    opacity.set(1);
    scheduleHide();
  }, [opacity, scheduleHide]);

  const handleDragStart = useCallback(
    (offset: number) => {
      draggingRef.current = true;
      if (hideTimer.current) clearTimeout(hideTimer.current);
      haptic('dragStart');
      if (labelAt) setLabel(labelAt(offset));
    },
    [labelAt],
  );

  const handleDragMove = useCallback(
    (offset: number) => {
      onScrollTo(offset);
      if (labelAt) {
        const next = labelAt(offset);
        setLabel((cur) => {
          if (next !== cur) haptic('tick');
          return next;
        });
      }
    },
    [labelAt, onScrollTo],
  );

  const handleDragEnd = useCallback(() => {
    draggingRef.current = false;
    setLabel(null);
    scheduleHide();
  }, [scheduleHide]);

  useEffect(() => () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
  }, []);

  useAnimatedReaction(
    () => scrollY.get(),
    (cur, prev) => {
      if (!dragging.get() && prev !== null && Math.abs(cur - prev) > 0.5) {
        scheduleOnRN(reveal);
      }
    },
    [reveal],
  );

  const thumbStyle = useAnimatedStyle(() => {
    const f = dragging.get() ? dragFraction.get() : scrubFraction(scrollY.get(), maxScrollSV.get());
    return {
      opacity: opacity.get(),
      transform: [{ translateY: f * roomSV.get() }],
    };
  });

  const pan = usePanGesture({
    enabled: visible,
    minDistance: 0,
    maxPointers: 1,
    onActivate: () => {
      'worklet';
      dragging.set(true);
      opacity.set(1);
      const ms = maxScrollSV.get();
      const r = roomSV.get();
      const f = scrubFraction(scrollY.get(), ms);
      dragStartTop.set(f * r);
      dragFraction.set(f);
      const offset = Math.round(f * ms);
      lastSentOffset.set(offset);
      scheduleOnRN(handleDragStart, offset);
    },
    onUpdate: (e) => {
      'worklet';
      const ms = maxScrollSV.get();
      const r = roomSV.get();
      const f = r > 0 ? Math.min(1, Math.max(0, (dragStartTop.get() + e.translationY) / r)) : 0;
      dragFraction.set(f);
      const offset = Math.round(f * ms);
      if (offset !== lastSentOffset.get()) {
        lastSentOffset.set(offset);
        scrollY.set(offset);
        scheduleOnRN(handleDragMove, offset);
      }
    },
    onFinalize: () => {
      'worklet';
      if (dragging.get()) {
        const ms = maxScrollSV.get();
        scrollY.set(Math.round(dragFraction.get() * ms));
        dragging.set(false);
        lastSentOffset.set(-1);
        scheduleOnRN(handleDragEnd);
      }
    },
  });

  return (
    <View style={[styles.track, { top, height: trackHeight }]} pointerEvents="box-none">
      <GestureDetector gesture={pan}>
        <Animated.View
          pointerEvents={visible ? 'auto' : 'none'}
          style={[styles.thumb, thumbStyle]}
          accessible={visible}
          accessibilityRole="adjustable"
          accessibilityLabel={accessibilityLabel}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={({ nativeEvent }) => {
            const direction = nativeEvent.actionName === 'increment' ? 1 : -1;
            const y = Math.max(0, Math.min(maxScroll, scrollY.get() + direction * trackHeight));
            reveal();
            onScrollTo(y);
          }}
        >
          {label ? (
            <View style={[styles.labelPill, { backgroundColor: colors.mediaBadge }]}>
              <Text style={[styles.labelText, { color: colors.mediaBadgeText }]} numberOfLines={1}>
                {label}
              </Text>
            </View>
          ) : null}
          <View style={[styles.pill, { backgroundColor: colors.card, borderColor: colors.glassBorder }]}>
            <View style={[styles.bar, { backgroundColor: colors.textPrimary }]} />
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

const styles = StyleSheet.create({
  track: { position: 'absolute', right: 0, width: HIT_W },
  thumb: {
    width: HIT_W,
    height: HIT_H,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingRight: Space.xs + 2,
  },
  pill: {
    width: PILL_W,
    height: PILL_H,
    borderRadius: Radii.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  bar: { width: BAR_W, height: BAR_H, borderRadius: Radii.pill, opacity: 0.55 },
  labelPill: {
    position: 'absolute',
    right: HIT_W,
    width: LABEL_W,
    alignItems: 'center',
    paddingHorizontal: Space.md,
    paddingVertical: Space.xs + 2,
    borderRadius: Radii.pill,
  },
  labelText: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
});
