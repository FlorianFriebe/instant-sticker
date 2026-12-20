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
import { scrubFraction, scrubOffset } from './galleryScrub';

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
  const dragging = useRef(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startTop = useRef(0);
  const room = Math.max(0, trackHeight - HIT_H);

  const scheduleHide = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (dragging.current) return;
      opacity.set(withTiming(0, { duration: FADE_OUT_MS }));
      setVisible(false);
    }, HIDE_DELAY_MS);
  }, [opacity]);

  const reveal = useCallback(() => {
    setVisible(true);
    opacity.set(1);
    scheduleHide();
  }, [opacity, scheduleHide]);

  useEffect(() => () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
  }, []);

  useAnimatedReaction(
    () => scrollY.get(),
    (cur, prev) => {
      if (prev !== null && Math.abs(cur - prev) > 0.5) {
        scheduleOnRN(reveal);
      }
    },
    [reveal],
  );

  const thumbStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: scrubFraction(scrollY.get(), maxScroll) * room }],
  }));

  const pan = usePanGesture({
    runOnJS: true,
    enabled: visible,
    onActivate: () => {
      dragging.current = true;
      if (hideTimer.current) clearTimeout(hideTimer.current);
      opacity.set(1);
      startTop.current = scrubFraction(scrollY.get(), maxScroll) * room;
      haptic('dragStart');
      setLabel(labelAt?.(scrollY.get()) ?? null);
    },
    onUpdate: (e) => {
      const offset = scrubOffset(startTop.current + HIT_H / 2 + e.translationY, trackHeight, HIT_H, maxScroll);
      onScrollTo(offset);
      const next = labelAt?.(offset) ?? null;
      setLabel((cur) => {
        if (next !== cur) haptic('tick');
        return next;
      });
    },
    onFinalize: () => {
      dragging.current = false;
      setLabel(null);
      scheduleHide();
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
