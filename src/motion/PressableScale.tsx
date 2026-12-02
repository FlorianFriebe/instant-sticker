import React from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, type AnimatedStyle } from 'react-native-reanimated';
import { Motion } from '../theme';
import { haptic, type HapticKind } from './haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<AnimatedStyle<ViewStyle>>;
  /** Scale while pressed; defaults to `Motion.pressScale`. */
  pressedScale?: number;
  /** Haptic fired on press (after the action), e.g. 'select' for tabs. */
  hapticOnPress?: HapticKind;
}

/** Pressable that springs down while held and back on release. */
export function PressableScale({
  style,
  pressedScale = Motion.pressScale,
  hapticOnPress,
  onPressIn,
  onPressOut,
  onPress,
  ...rest
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        scale.set(withSpring(pressedScale, Motion.press));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withSpring(1, Motion.press));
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
