/**
 * Direction-aware rolling label for live counters (e.g. "1 ausgewählt" → "2 ausgewählt",
 * "1 Pack" → "2 Packs"). Slides subtly upward when the count increases and downward when it
 * decreases; instant when system reduced-motion is enabled.
 */
import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { Text } from '../components/ui/Text';
import { quickGlide } from './glide';

interface AnimatedCountProps {
  /** Numeric value driving the slide direction (up on increase, down on decrease). */
  value: number;
  /** Formatted text to display (e.g. "3 Packs"). */
  text: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}

const SLIDE_PX = 8;

export const AnimatedCount: React.FC<AnimatedCountProps> = ({
  value,
  text,
  style,
  numberOfLines = 1,
}) => {
  const reduceMotion = useReducedMotion();
  const prevValue = useRef(value);
  const direction = useSharedValue(1);
  const progress = useSharedValue(1);

  useEffect(() => {
    if (value === prevValue.current) return;
    const dir = value > prevValue.current ? 1 : -1;
    prevValue.current = value;
    if (reduceMotion) {
      progress.set(1);
      return;
    }
    direction.set(dir);
    progress.set(0);
    progress.set(quickGlide(1));
  }, [value, reduceMotion, direction, progress]);

  const animStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const y = interpolate(p, [0, 1], [SLIDE_PX * direction.get(), 0]);
    return {
      opacity: interpolate(p, [0, 0.4, 1], [0.25, 0.85, 1]),
      transform: [{ translateY: y }],
    };
  });

  return (
    <View style={styles.clip}>
      <Animated.View style={animStyle}>
        <Text style={style} numberOfLines={numberOfLines}>
          {text}
        </Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
});
