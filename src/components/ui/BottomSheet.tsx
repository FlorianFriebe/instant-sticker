import React from 'react';
import { type LayoutChangeEvent, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic, rubberBand } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Motion, Radii, SheetLayout, Space } from '../../theme';
import { sheetRelease } from './sheetMath';

interface BottomSheetProps {
  children: React.ReactNode;
  /** Show the small drag handle at the top. */
  handle?: boolean;
  /**
   * When set, the sheet closes when its handle is tapped, or pulled down by the
   * handle and released far or fast enough (the caller closes its modal here).
   */
  onDismiss?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Docked sheet at the bottom of a screen (editor tools, pack picker, share).
 * Layout only: the screen decides when it is shown. Rules (docs/Design-Regeln.md):
 * the handle closes on tap, only the handle area drags, pulling up never shows
 * a gap below the sheet, and the content clears the navigation bar.
 */
export function BottomSheet({ children, handle = true, onDismiss, style }: BottomSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const sheetStyle = [
    styles.sheet,
    { backgroundColor: colors.sheet, paddingBottom: insets.bottom + Space.xl },
    style,
  ];
  const filler = <View pointerEvents="none" style={[styles.filler, { backgroundColor: colors.sheet }]} />;
  const handleBar = handle ? <View style={[styles.handle, { backgroundColor: colors.handle }]} /> : null;

  if (!onDismiss) {
    return (
      <View style={sheetStyle}>
        {handleBar}
        {children}
        {filler}
      </View>
    );
  }
  return (
    <SwipeDownSheet onDismiss={onDismiss} style={sheetStyle} handleBar={handleBar} filler={filler}>
      {children}
    </SwipeDownSheet>
  );
}

interface SwipeDownSheetProps {
  children: React.ReactNode;
  onDismiss: () => void;
  style: StyleProp<ViewStyle>;
  handleBar: React.ReactNode;
  filler: React.ReactNode;
}

function SwipeDownSheet({ children, onDismiss, style, handleBar, filler }: SwipeDownSheetProps) {
  const offset = useSharedValue(0);
  const travel = useSharedValue(0);
  const passed = useSharedValue(false);

  const onLayout = (e: LayoutChangeEvent) => {
    travel.set(e.nativeEvent.layout.height);
  };

  const close = () => {
    offset.set(
      withSpring(travel.get(), Motion.snap, (done) => {
        if (done) scheduleOnRN(onDismiss);
      })
    );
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
      // Down follows the finger; up resists (the filler keeps the bottom covered).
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
      if (sheetRelease(offset.get(), e.velocityY, max, Motion.swipeCommitFraction, Motion.swipeCommitVelocity)) {
        offset.set(
          withSpring(max, Motion.snap, (done) => {
            if (done) scheduleOnRN(onDismiss);
          })
        );
      } else {
        offset.set(withSpring(0, Motion.snap));
        scheduleOnRN(haptic, 'snap');
      }
    },
  });

  const animated = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));

  return (
    // Modals on Android need their own gesture root.
    <GestureHandlerRootView style={styles.root}>
      <Animated.View onLayout={onLayout} style={[style, animated]}>
        <GestureDetector gesture={pan}>
          <Pressable
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Schließen"
            style={styles.grabZone}
          >
            {handleBar}
          </Pressable>
        </GestureDetector>
        {children}
        {filler}
      </Animated.View>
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
    gap: Space.md,
  },
  grabZone: {
    // Full-width strip above the content: tap closes, drag pulls the sheet.
    // The content below overlaps its lower part, so the layout matches a plain handle.
    height: SheetLayout.grabZone,
    marginTop: -Space.sm,
    marginBottom: -Space.xl,
    marginHorizontal: -Space.lg,
    paddingTop: Space.sm,
    alignItems: 'center',
  },
  handle: {
    alignSelf: 'center',
    width: SheetLayout.handleWidth,
    height: SheetLayout.handleHeight,
    borderRadius: Radii.pill,
    marginBottom: Space.xs,
  },
  filler: {
    // Sheet colour below the sheet, so pulling it up never shows what is behind.
    position: 'absolute',
    left: 0,
    right: 0,
    top: '100%',
    height: SheetLayout.filler,
  },
});
