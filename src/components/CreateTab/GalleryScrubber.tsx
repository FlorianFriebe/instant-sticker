/** Draggable vertical scroll thumb shared by the gallery and pack screens. */
import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { haptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { scrubFraction, scrubOffset } from './galleryScrub';

/** Visible bar and the larger area that takes the finger. */
const BAR_W = 6;
const BAR_H = 44;
const HIT_W = 32;
const HIT_H = 64;
/** Wide enough for "September 2026". */
const PILL_W = 150;

interface GalleryScrubberProps {
  scrollY: SharedValue<number>;
  maxScroll: number;
  /** Where the track starts: below the list header (inbox and filter pills), never over it. */
  top: number;
  /** Height of the track (from `top` to above the bottom nav). */
  trackHeight: number;
  /** Month shown in the pill for an offset, e.g. "November 2026". */
  labelAt?: (offset: number) => string | null;
  accessibilityLabel?: string;
  /** Pack grids use a narrower gutter to keep their action buttons clear. */
  compact?: boolean;
  onScrollTo: (offset: number) => void;
}

/**
 * Month bar on the right edge, like a phone gallery: always there and always grabbable (the list
 * has no other scroll bar); dragging it jumps through the whole gallery with a pill naming the month.
 */
export const GalleryScrubber: React.FC<GalleryScrubberProps> = ({
  scrollY,
  maxScroll,
  top,
  trackHeight,
  labelAt,
  onScrollTo,
  accessibilityLabel = 'Durch die Monate springen',
  compact = false,
}) => {
  const { colors } = useTheme();
  const [label, setLabel] = useState<string | null>(null);
  const startTop = useRef(0);
  const width = compact ? Space.xl : HIT_W;
  const room = Math.max(0, trackHeight - HIT_H);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: scrubFraction(scrollY.get(), maxScroll) * room }],
  }));

  const pan = usePanGesture({
    runOnJS: true,
    onActivate: () => {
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
      setLabel(null);
    },
  });

  return (
    <View style={[styles.track, { top, height: trackHeight, width }]} pointerEvents="box-none">
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.thumb, { width }, thumbStyle]} accessible
          accessibilityRole="adjustable" accessibilityLabel={accessibilityLabel}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={({ nativeEvent }) => {
            const direction = nativeEvent.actionName === 'increment' ? 1 : -1;
            const y = Math.max(0, Math.min(maxScroll, scrollY.get() + direction * trackHeight));
            onScrollTo(y);
          }}>
          {label ? (
            <View style={[styles.pill, { backgroundColor: colors.inverse }]}>
              <Text style={[styles.pillText, { color: colors.inverseText }]} numberOfLines={1}>
                {label}
              </Text>
            </View>
          ) : null}
          <View style={[styles.bar, { backgroundColor: colors.inverse }]} />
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: { width: BAR_W, height: BAR_H, borderRadius: Radii.pill },
  pill: {
    position: 'absolute',
    right: HIT_W,
    width: PILL_W,
    alignItems: 'center',
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radii.pill,
  },
  pillText: { fontFamily: Fonts.bold, fontSize: FontSize.body },
});
