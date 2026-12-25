/** Three arrows beside the held microphone that light up one after the other: it can be slid this way. */
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation, Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { CaretLeft, CaretRight } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Motion } from '../../../theme';

const SIZE = 16;
const DIM = 0.3;
const COUNT = 3;

/** [step] counts from the microphone outwards. */
function Arrow({ to, step, clock }: { to: 'left' | 'right'; step: number; clock: SharedValue<number> }) {
  const { colors } = useTheme();
  const Icon = to === 'left' ? CaretLeft : CaretRight;
  const still = useReducedMotion();
  const style = useAnimatedStyle(() => {
    const away = Math.abs(clock.get() * (COUNT + 1) - step - 0.5);
    return { opacity: still ? 1 : DIM + (1 - DIM) * Math.max(0, 1 - away) };
  });
  return <Animated.View style={style}><Icon size={SIZE} color={colors.textPrimary} weight="bold" /></Animated.View>;
}

export function SlideArrows({ to }: { to: 'left' | 'right' }) {
  const clock = useSharedValue(0);
  useEffect(() => {
    clock.set(withRepeat(withTiming(1, { duration: Motion.recordArrowsMs, easing: Easing.linear }), -1));
    return () => cancelAnimation(clock);
  }, [clock]);
  const steps = to === 'left' ? [2, 1, 0] : [0, 1, 2];
  return (
    <Animated.View pointerEvents="none" entering={FadeIn.duration(Motion.fadeMs)} style={styles.row}>
      {steps.map((step) => <Arrow key={step} to={to} step={step} clock={clock} />)}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
});
