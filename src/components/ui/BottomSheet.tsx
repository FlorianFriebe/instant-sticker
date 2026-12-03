import React from 'react';
import { type LayoutChangeEvent, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic, rubberBand } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Motion, Radii, Space } from '../../theme';

interface BottomSheetProps {
  children: React.ReactNode;
  /** Show the small drag handle at the top. */
  handle?: boolean;
  /**
   * When set, the sheet can be pulled down and closes when released far or fast
   * enough (the caller closes its modal here).
   */
  onDismiss?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Docked sheet at the bottom of a screen (editor tools, pack picker, share).
 * Layout only: the screen decides when it is shown. With `onDismiss` it can be
 * swiped down to close.
 */
export function BottomSheet({ children, handle = true, onDismiss, style }: BottomSheetProps) {
  const { colors } = useTheme();
  const sheetStyle = [styles.sheet, { backgroundColor: colors.sheet }, style];
  const content = (
    <>
      {handle ? <View style={[styles.handle, { backgroundColor: colors.handle }]} /> : null}
      {children}
    </>
  );
  if (!onDismiss) return <View style={sheetStyle}>{content}</View>;
  return (
    <SwipeDownSheet onDismiss={onDismiss} style={sheetStyle}>
      {content}
    </SwipeDownSheet>
  );
}

interface SwipeDownSheetProps {
  children: React.ReactNode;
  onDismiss: () => void;
  style: StyleProp<ViewStyle>;
}

function SwipeDownSheet({ children, onDismiss, style }: SwipeDownSheetProps) {
  const offset = useSharedValue(0);
  const travel = useSharedValue(0);
  const passed = useSharedValue(false);

  const onLayout = (e: LayoutChangeEvent) => {
    travel.set(e.nativeEvent.layout.height);
  };

  const pan = usePanGesture({
    activeOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    failOffsetX: [-Motion.swipeActivate, Motion.swipeActivate],
    onActivate: () => {
      'worklet';
      passed.set(false);
    },
    onUpdate: (e) => {
      'worklet';
      const max = travel.get();
      // Down follows the finger; up resists.
      offset.set(rubberBand(e.translationY, 0, max, Math.max(1, max), Motion.rubberBand));
      const past = offset.get() > max * Motion.swipeCommitFraction;
      if (past !== passed.get()) {
        passed.set(past);
        if (past) scheduleOnRN(haptic, 'threshold');
      }
    },
    onDeactivate: (e) => {
      'worklet';
      const max = travel.get();
      const close =
        e.velocityY > Motion.swipeCommitVelocity ||
        (e.velocityY > -Motion.swipeCommitVelocity && offset.get() > max * Motion.swipeCommitFraction);
      if (close) {
        offset.set(
          withSpring(max, Motion.heavy, (done) => {
            if (done) scheduleOnRN(onDismiss);
          })
        );
      } else {
        offset.set(withSpring(0, Motion.heavy));
      }
    },
  });

  const animated = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));

  return (
    // Modals on Android need their own gesture root.
    <GestureHandlerRootView style={styles.root}>
      <GestureDetector gesture={pan}>
        <Animated.View onLayout={onLayout} style={[style, animated]}>
          {children}
        </Animated.View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 0 },
  sheet: {
    borderTopLeftRadius: Radii.sheet,
    borderTopRightRadius: Radii.sheet,
    paddingHorizontal: Space.lg,
    paddingTop: Space.sm,
    paddingBottom: Space.xl,
    gap: Space.md,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    marginBottom: Space.xs,
  },
});
