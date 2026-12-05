import React, { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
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
  /** Height of the track (the list without the bottom nav). */
  trackHeight: number;
  /** Month shown in the pill for an offset, e.g. "November 2026". */
  labelAt: (offset: number) => string | null;
  onScrollTo: (offset: number) => void;
}

/**
 * Month bar on the right edge, like a phone gallery: it shows while the grid scrolls,
 * and dragging it jumps through the whole gallery with a pill naming the month.
 */
export const GalleryScrubber: React.FC<GalleryScrubberProps> = ({
  scrollY,
  maxScroll,
  trackHeight,
  labelAt,
  onScrollTo,
}) => {
  const { colors } = useTheme();
  const [label, setLabel] = useState<string | null>(null);
  /** The bar only takes touches while it can be seen, so the tiles under it stay tappable. */
  const [shown, setShown] = useState(false);
  const opacity = useSharedValue(0);
  const dragging = useSharedValue(false);
  const startTop = useRef(0);
  const room = Math.max(0, trackHeight - HIT_H);

  // Any scroll shows the bar; it fades out a moment after the list rests.
  useAnimatedReaction(
    () => scrollY.get(),
    (_now, before) => {
      if (before === null || dragging.get()) return;
      opacity.set(withTiming(1, { duration: Motion.fadeMs }, () => {
        opacity.set(withDelay(Motion.scrubberHideMs, withTiming(0, { duration: Motion.fadeMs })));
      }));
    }
  );

  useAnimatedReaction(
    () => opacity.get() > 0.05,
    (now, before) => {
      if (now !== before) scheduleOnRN(setShown, now);
    }
  );

  const thumbStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: scrubFraction(scrollY.get(), maxScroll) * room }],
  }));

  const pan = usePanGesture({
    runOnJS: true,
    onActivate: () => {
      dragging.set(true);
      opacity.set(1);
      startTop.current = scrubFraction(scrollY.get(), maxScroll) * room;
      haptic('dragStart');
      setLabel(labelAt(scrollY.get()));
    },
    onUpdate: (e) => {
      const offset = scrubOffset(startTop.current + HIT_H / 2 + e.translationY, trackHeight, HIT_H, maxScroll);
      onScrollTo(offset);
      const next = labelAt(offset);
      setLabel((cur) => {
        if (next !== cur) haptic('tick');
        return next;
      });
    },
    onFinalize: () => {
      dragging.set(false);
      setLabel(null);
      opacity.set(withDelay(Motion.scrubberHideMs, withTiming(0, { duration: Motion.fadeMs })));
    },
  });

  return (
    <View style={[styles.track, { height: trackHeight }]} pointerEvents={shown ? 'box-none' : 'none'}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.thumb, thumbStyle]} accessibilityLabel="Durch die Monate springen">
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
  track: { position: 'absolute', top: 0, right: 0, width: HIT_W },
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
