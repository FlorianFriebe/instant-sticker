/** White card of the save flow with exactly two heights; it slides, its content cross-fades. */
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { glide } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Motion, Radii, SheetLayout, Space } from '../../theme';
import { CARD_TOP, type SaveFlowLayout } from './saveFlowLayout';

interface FlowCardProps {
  layout: SaveFlowLayout;
  low: boolean;
  children: React.ReactNode;
}

export function FlowCard({ layout, low, children }: FlowCardProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const down = useSharedValue(low ? 1 : 0);
  useEffect(() => {
    down.set(reduceMotion ? Number(low) : glide(low ? 1 : 0));
  }, [low, down, reduceMotion]);
  const travel = layout.tall.height - layout.low.height;
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: down.get() * travel }] }));
  return (
    <Animated.View
      style={[styles.card, { top: layout.tall.top, height: layout.tall.height, backgroundColor: colors.sheet }, style]}
    >
      {children}
    </Animated.View>
  );
}

interface FlowPanelProps {
  /** Height of the content (`layout.tall.content` or `layout.low.content`). */
  height: number;
  children: React.ReactNode;
}

/** One step inside the card; fades in and out in place. */
export function FlowPanel({ height, children }: FlowPanelProps) {
  return (
    <Animated.View
      entering={FadeIn.duration(Motion.fadeMs)}
      exiting={FadeOut.duration(Motion.fadeMs)}
      style={styles.panel}
    >
      <View style={[styles.content, { height }]}>{children}</View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    width: '100%',
    maxWidth: SheetLayout.maxWidth,
    alignSelf: 'center',
    borderTopLeftRadius: Radii.sheet,
    borderTopRightRadius: Radii.sheet,
    overflow: 'hidden',
  },
  panel: { position: 'absolute', left: 0, right: 0, top: CARD_TOP, paddingHorizontal: Space.lg },
  content: { justifyContent: 'space-between' },
});
