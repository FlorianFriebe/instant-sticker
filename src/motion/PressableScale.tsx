import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, type AnimatedStyle } from 'react-native-reanimated';
import { Motion } from '../theme';
import { haptic, type HapticKind } from './haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Reads the last numeric `opacity` from a style prop without allocating a flattened object. */
function findOpacity(style: unknown): number | undefined {
  if (!style || typeof style !== 'object') return undefined;
  if (Array.isArray(style)) {
    for (let i = style.length - 1; i >= 0; i--) {
      const value = findOpacity(style[i]);
      if (value !== undefined) return value;
    }
    return undefined;
  }
  const op = (style as { opacity?: unknown }).opacity;
  return typeof op === 'number' ? op : undefined;
}

interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<AnimatedStyle<ViewStyle>>;
  /** Scale while pressed; defaults to `Motion.pressScale`. */
  pressedScale?: number;
  /** Haptic fired on press (after the action); plain taps usually have none. */
  hapticOnPress?: HapticKind;
}

/** Pressable that sinks in slightly while held and glides back on release, without bouncing. */
export function PressableScale({
  style,
  pressedScale = Motion.pressScale,
  hapticOnPress,
  onPressIn,
  onPressOut,
  onPress,
  ...rest
}: PressableScaleProps) {
  // 0 = resting, 1 = pressed; drives both the scale and the slight darkening.
  const pressed = useSharedValue(0);
  const reduceMotion = useReducedMotion();
  // A dimmed button (disabled, does not fit) keeps its own opacity and darkens from there.
  const resting = findOpacity(style) ?? 1;
  const animated = useAnimatedStyle(() => {
    const p = pressed.get();
    return {
      opacity: resting * (1 - (1 - Motion.pressOpacity) * p),
      transform: [{ scale: reduceMotion ? 1 : 1 - (1 - pressedScale) * p }],
    };
  });
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        pressed.set(withSpring(1, Motion.press));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        pressed.set(withSpring(0, Motion.press));
        onPressOut?.(e);
      }}
      onPress={(e) => {
        onPress?.(e);
        if (hapticOnPress) haptic(hapticOnPress);
      }}
      style={[style, animated]}
    />
  );
}
