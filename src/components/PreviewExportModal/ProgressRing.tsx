import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '../../ThemeContext';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const STROKE = 5;

interface ProgressRingProps {
  size: number;
  /** 0–1. */
  progress: number;
  /** How long the ring takes to reach [progress]. */
  durationMs: number;
  children?: React.ReactNode;
}

/** Orange ring that fills clockwise from the top, with content in the middle. */
export const ProgressRing: React.FC<ProgressRingProps> = ({ size, progress, durationMs, children }) => {
  const { colors } = useTheme();
  const r = (size - STROKE) / 2;
  const circumference = 2 * Math.PI * r;
  const value = useSharedValue(0);

  useEffect(() => {
    value.set(withTiming(Math.min(1, Math.max(0, progress)), { duration: durationMs, easing: Easing.out(Easing.quad) }));
  }, [progress, durationMs, value]);

  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: circumference * (1 - value.get()) }));

  return (
    <View style={[styles.box, { width: size, height: size }]}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.segment} strokeWidth={STROKE} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.accent}
          strokeWidth={STROKE}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={animatedProps}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
});
