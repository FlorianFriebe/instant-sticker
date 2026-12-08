/**
 * Vertical handle on the inner edge of a tablet side panel (editor tools, pack list).
 * Drag it across to the other side: the panel moves there (left-handed use). Where the panel can
 * fold in, dragging toward the edge or a tap folds it in and out.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { HandSide } from '../../app/handSide';
import { haptic } from '../../motion';
import { Motion, Radii, SideLayout } from '../../theme';
import { useTheme } from '../../ThemeContext';

interface SideHandleProps {
  /** Side of the screen the panel is on (the handle sits on its inner edge). */
  side: HandSide;
  /** Dragged across: move the panel to the other side. */
  onSwitch: () => void;
  /** Tap or drag toward the edge; leave out where the panel does not fold. */
  onToggle?: () => void;
}

export const SideHandle: React.FC<SideHandleProps> = ({ side, onSwitch, onToggle }) => {
  const { colors } = useTheme();
  const dx = useSharedValue(0);
  // Toward the middle of the screen is negative for a panel on the right.
  const inward = side === 'right' ? -1 : 1;
  const pan = usePanGesture({
    activeOffsetX: [-Motion.swipeActivate, Motion.swipeActivate],
    onUpdate: (e) => {
      'worklet';
      dx.set(e.translationX);
    },
    onDeactivate: (e) => {
      'worklet';
      const toward = e.translationX * inward;
      if (toward > Motion.sideSwitch) {
        scheduleOnRN(haptic, 'snap');
        scheduleOnRN(onSwitch);
      } else if (onToggle && -toward > Motion.sideCollapse) {
        scheduleOnRN(haptic, 'snap');
        scheduleOnRN(onToggle);
      }
      dx.set(withSpring(0, Motion.snap));
    },
  });
  const tap = useTapGesture({
    enabled: onToggle != null,
    onActivate: () => {
      'worklet';
      if (onToggle) scheduleOnRN(onToggle);
    },
  });
  const grab = useExclusiveGestures(pan, tap);
  const barStyle = useAnimatedStyle(() => ({ transform: [{ translateX: dx.get() }] }));
  return (
    <GestureDetector gesture={grab}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Griff: auf die andere Seite ziehen"
        accessibilityActions={[{ name: 'activate', label: 'Seite wechseln' }]}
        onAccessibilityAction={onSwitch}
        style={styles.grab}
      >
        <Animated.View style={[styles.bar, { backgroundColor: colors.handle }, barStyle]} />
      </View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  grab: { width: SideLayout.grabWidth, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  bar: { width: SideLayout.barWidth, height: SideLayout.barHeight, borderRadius: Radii.pill },
});
