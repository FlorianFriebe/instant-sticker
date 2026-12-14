/**
 * Handle of a tablet side panel (editor tools, pack list). Open (H2): no extra part, the card's inner
 * edge itself carries the grip line. Drag it toward the edge and the panel slides away under the finger
 * (let go past a third: it folds in); tap it to fold in and out. Drag it across to the other side: the
 * panel moves there (left-handed use). Folded (H1): a white tab of the card peeks out at the screen edge
 * with an orange line; pull or tap it to bring the card back.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { HandSide } from '../../app/handSide';
import { haptic } from '../../motion';
import { Motion, Radii, SideLayout, Space } from '../../theme';
import { useTheme } from '../../ThemeContext';
import { foldDecision, trackSideFold } from './sideHandleMath';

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
  const grabX = useSharedValue(0);
  const grabDx = useSharedValue(0);
  const grabOffset = useSharedValue(0);
  // Toward the middle of the screen is negative for a panel on the right.
  const inward = side === 'right' ? -1 : 1;
  const canFold = onToggle != null && offset != null && panelWidth > 0;
  const pan = usePanGesture({
    activeOffsetX: [-Motion.swipeActivate, Motion.swipeActivate],
    onActivate: (e) => {
      'worklet';
      cancelAnimation(dx);
      grabX.set(e.translationX);
      grabDx.set(dx.get());
      if (canFold && !folded) {
        cancelAnimation(offset);
        grabOffset.set(offset.get());
      }
    },
    onUpdate: (e) => {
      'worklet';
      const delta = e.translationX - grabX.get();
      if (canFold && !folded) {
        offset.set(trackSideFold(grabOffset.get(), delta * inward, panelWidth).offset);
        dx.set(0);
      } else {
        dx.set(grabDx.get() + delta);
      }
    },
    onDeactivate: (e) => {
      'worklet';
      const delta = e.translationX - grabX.get();
      let toward = delta * inward;
      if (canFold && !folded) {
        const tracked = trackSideFold(grabOffset.get(), toward, panelWidth);
        toward = tracked.inward - tracked.offset;
      }
      const decision = foldDecision(toward, folded, canFold || onToggle != null, panelWidth, Motion.sideSwitch, Motion.sideCollapse, e.canceled);
      if (decision === 'switch') {
        scheduleOnRN(haptic, 'snap');
        scheduleOnRN(onSwitch);
      } else if (decision === 'toggle' && onToggle) {
        if (canFold && !folded) {
          // Slide the rest of the way out, then fold.
          offset.set(withSpring(panelWidth, { ...Motion.snap, velocity: Math.max(0, -e.velocityX * inward) }, (finished) => {
            if (finished) {
              scheduleOnRN(haptic, 'snap');
              scheduleOnRN(onToggle);
            }
          }));
        } else {
          scheduleOnRN(haptic, 'snap');
          scheduleOnRN(onToggle);
        }
      } else if (canFold) {
        offset.set(withSpring(0, { ...Motion.snap, velocity: e.canceled ? 0 : Math.min(0, -e.velocityX * inward) }));
      }
      dx.set(withSpring(0, Motion.snap));
    },
  });
  const tap = useTapGesture({
    enabled: onToggle != null,
    onActivate: () => {
      'worklet';
      if (!onToggle) return;
      if (canFold && !folded) offset.set(withSpring(panelWidth, Motion.snap, (finished) => {
        if (finished) scheduleOnRN(onToggle);
      }));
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
        {folded ? (
          <Animated.View
            style={[
              styles.tab,
              side === 'right' ? styles.tabAtRight : styles.tabAtLeft,
              { backgroundColor: colors.sheet },
              tabStyle,
            ]}
          >
            <View style={[styles.bar, { backgroundColor: colors.accent }]} />
          </Animated.View>
        ) : (
          // The line lies just inside the card's edge (the grab strip reaches half over the image).
          <Animated.View style={[styles.edgeLine, side === 'right' ? styles.lineRight : styles.lineLeft, tabStyle]}>
            <View style={[styles.bar, { backgroundColor: colors.handle }]} />
          </Animated.View>
        )}
      </View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  grab: { width: SideLayout.tabWidth, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  edgeLine: { width: SideLayout.tabWidth, height: SideLayout.tabHeight, alignItems: 'center', justifyContent: 'center' },
  // Half the strip lies over the image: move the line onto the card.
  lineRight: { transform: [{ translateX: SideLayout.tabWidth / 2 - Space.xs }] },
  lineLeft: { transform: [{ translateX: Space.xs - SideLayout.tabWidth / 2 }] },
  // Folded: square on the screen edge, round toward the image, like a tab of the card.
  tabAtRight: { borderTopRightRadius: 0, borderBottomRightRadius: 0 },
  tabAtLeft: { borderTopLeftRadius: 0, borderBottomLeftRadius: 0 },
  tab: {
    width: SideLayout.tabWidth,
    height: SideLayout.tabHeight,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  bar: { width: SideLayout.barWidth, height: SideLayout.barHeight, borderRadius: Radii.pill },
});
