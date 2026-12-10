/** A round-ended indicator pill that glides and stretches with transforms only (no layout per frame). */
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { SlidingIndicator } from './useSlidingIndicator';

/** Width the middle piece is drawn at before it is stretched. */
const BASE = 100;

interface SlidingPillProps {
  indicator: SlidingIndicator;
  /** Pill height; the ends are half circles of this height. */
  height: number;
  color: string;
  /** Placement in the container (e.g. `top`); the pill is absolutely positioned. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Draws `useSlidingIndicator`'s pill as two half-circle ends and a stretched middle. Changing a
 * width every frame makes Android lay out the whole screen again; moving and stretching does not,
 * so the pill stays smooth while a swipe or a list is busy at the same time.
 */
export function SlidingPill({ indicator, height, color, style }: SlidingPillProps) {
  const { left, right, visible } = indicator;
  const r = height / 2;
  const container = useAnimatedStyle(() => ({ opacity: visible.get() }));
  const leftCap = useAnimatedStyle(() => ({ transform: [{ translateX: left.get() }] }));
  const rightCap = useAnimatedStyle(() => ({
    transform: [{ translateX: Math.max(left.get(), right.get() - height) }],
  }));
  const middle = useAnimatedStyle(() => {
    const w = Math.max(0, right.get() - left.get() - height);
    return { transform: [{ translateX: left.get() + r + w / 2 - BASE / 2 }, { scaleX: w / BASE }] };
  });
  const cap = { width: height, height, borderRadius: r, backgroundColor: color };
  return (
    <Animated.View pointerEvents="none" style={[styles.frame, { height }, style, container]}>
      <Animated.View style={[styles.piece, cap, leftCap]} />
      <Animated.View style={[styles.piece, { width: BASE, height, backgroundColor: color }, middle]} />
      <Animated.View style={[styles.piece, cap, rightCap]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: { position: 'absolute', left: 0, right: 0 },
  piece: { position: 'absolute', left: 0, top: 0 },
});

