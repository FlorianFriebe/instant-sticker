/**
 * Vertical handle on the inner edge of a tablet side panel (editor tools, pack list): a small white
 * tab fixed to the panel, half over the image. Drag it toward the edge and the panel slides away under
 * the finger (let go past a third: it folds in); tap it to fold in and out. Drag it across to the other
 * side: the panel moves there (left-handed use). Folded, only the tab floats over the image.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { HandSide } from '../../app/handSide';
import { haptic } from '../../motion';
import { Motion, Radii, SideLayout } from '../../theme';
import { useTheme } from '../../ThemeContext';
import { foldDecision } from './sideHandleMath';

interface SideHandleProps {
  /** Side of the screen the panel is on (the handle sits on its inner edge). */
  side: HandSide;
  /** Dragged across: move the panel to the other side. */
  onSwitch: () => void;
  /** Tap or drag toward the edge; leave out where the panel does not fold. */
  onToggle?: () => void;
  /** The panel is folded in: the tab floats over the image. */
  folded?: boolean;
  /** Width of the panel, for the slide while dragging. */
  panelWidth?: number;
  /** How far the panel is pushed toward the edge (0 = open); the panel reads it for its slide. */
  offset?: SharedValue<number>;
}

export const SideHandle: React.FC<SideHandleProps> = ({
  side,
  onSwitch,
  onToggle,
  folded = false,
  panelWidth = 0,
  offset,
}) => {
  const { colors } = useTheme();
  const dx = useSharedValue(0);
  // Toward the middle of the screen is negative for a panel on the right.
  const inward = side === 'right' ? -1 : 1;
  const canFold = onToggle != null && offset != null && panelWidth > 0;
  const pan = usePanGesture({
    activeOffsetX: [-Motion.swipeActivate, Motion.swipeActivate],
    onUpdate: (e) => {
      'worklet';
      const toward = e.translationX * inward;
      if (canFold && !folded && toward < 0) {
        // The panel follows the finger toward the edge.
        offset.set(Math.min(panelWidth, -toward));
        dx.set(0);
      } else {
        dx.set(e.translationX);
      }
    },
    onDeactivate: (e) => {
      'worklet';
      const toward = e.translationX * inward;
      const decision = foldDecision(toward, folded, canFold || onToggle != null, panelWidth, Motion.sideSwitch, Motion.sideCollapse);
      if (decision === 'switch') {
        scheduleOnRN(haptic, 'snap');
        scheduleOnRN(onSwitch);
      } else if (decision === 'toggle' && onToggle) {
        scheduleOnRN(haptic, 'snap');
        if (canFold && !folded) {
          // Slide the rest of the way out, then fold.
          offset.set(withSpring(panelWidth, Motion.snap, () => scheduleOnRN(onToggle)));
        } else {
          scheduleOnRN(onToggle);
        }
      } else if (canFold) {
        offset.set(withSpring(0, Motion.snap));
      }
      dx.set(withSpring(0, Motion.snap));
    },
  });
  const tap = useTapGesture({
    enabled: onToggle != null,
    onActivate: () => {
      'worklet';
      if (!onToggle) return;
      if (canFold && !folded) offset.set(withSpring(panelWidth, Motion.snap, () => scheduleOnRN(onToggle)));
      else scheduleOnRN(onToggle);
    },
  });
  const grab = useExclusiveGestures(pan, tap);
  const tabStyle = useAnimatedStyle(() => ({ transform: [{ translateX: dx.get() }] }));
  return (
    <GestureDetector gesture={grab}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={onToggle ? 'Griff: tippen klappt ein und aus, auf die andere Seite ziehen' : 'Griff: auf die andere Seite ziehen'}
        accessibilityActions={[{ name: 'activate', label: 'Seite wechseln' }]}
        onAccessibilityAction={onSwitch}
        style={styles.grab}
      >
        <Animated.View style={[styles.tab, { backgroundColor: colors.sheet }, tabStyle]}>
          <View style={[styles.bar, { backgroundColor: colors.handle }]} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  grab: { width: SideLayout.tabWidth, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  tab: {
    width: SideLayout.tabWidth,
    height: SideLayout.tabHeight,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  bar: { width: SideLayout.barWidth, height: SideLayout.barHeight, borderRadius: Radii.pill },
});
