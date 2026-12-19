import React from 'react';
import { type LayoutChangeEvent, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic } from '../../motion';
import { dragFromVisible } from '../../motion/rubberBand';
import { useTheme } from '../../ThemeContext';
import { Motion, Radii, SheetLayout, Space } from '../../theme';
import { sheetRelease } from './sheetMath';

interface BottomSheetProps {
  children: React.ReactNode;
  /**
   * When set, the sheet shows the grey handle: tap it to close, or drag it down
   * and let go far or fast enough (the caller closes its modal here). Without
   * it there is no handle, since a handle that does nothing would mislead.
   */
  onDismiss?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Docked sheet at the bottom of a screen (share, pack menu, save flow …).
 * Rules (docs/Design-Regeln.md): it is as tall as its content and never
 * scrolls; the handle closes on tap and drags the sheet; pulling up never
 * shows a gap below it; the content clears the navigation bar.
 * Inside a Modal, use `SheetModal`, which supplies the right insets.
 */
export function BottomSheet({ children, onDismiss, style }: BottomSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const sheetStyle = [
    styles.width,
    styles.sheet,
    { backgroundColor: colors.sheet, paddingBottom: insets.bottom + Space.xl },
    onDismiss ? null : styles.noHandle,
    style,
  ];
  const filler = <View pointerEvents="none" style={[styles.filler, { backgroundColor: colors.sheet }]} />;

  if (!onDismiss) {
    return (
      <View style={sheetStyle}>
        {children}
        {filler}
      </View>
    );
  }
  return (
    <SwipeDownSheet onDismiss={onDismiss} style={sheetStyle} filler={filler}>
      {children}
    </SwipeDownSheet>
  );
}

interface SwipeDownSheetProps {
  children: React.ReactNode;
  onDismiss: () => void;
  style: StyleProp<ViewStyle>;
  filler: React.ReactNode;
}

function SwipeDownSheet({ children, onDismiss, style, filler }: SwipeDownSheetProps) {
  const { colors } = useTheme();
  const offset = useSharedValue(0);
  const travel = useSharedValue(0);
  const passed = useSharedValue(false);
  const origin = useSharedValue(0);
  const activationY = useSharedValue(0);
  const closeVersion = useSharedValue(0);

  const onLayout = (e: LayoutChangeEvent) => {
    travel.set(e.nativeEvent.layout.height);
  };

  const dismissIfCurrent = (version: number) => {
    if (closeVersion.get() !== version) return;
    closeVersion.set(version + 1);
    onDismiss();
  };

  const closeTo = (max: number, velocity = 0) => {
    'worklet';
    const version = closeVersion.get() + 1;
    closeVersion.set(version);
    offset.set(
      withSpring(max, { ...Motion.snap, velocity }, (done) => {
        if (done && closeVersion.get() === version) scheduleOnRN(dismissIfCurrent, version);
      })
    );
  };

  const pan = usePanGesture({
    activeOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    failOffsetX: [-Motion.swipeActivate, Motion.swipeActivate],
    maxPointers: 1,
    onActivate: (e) => {
      'worklet';
      closeVersion.set(closeVersion.get() + 1);
      cancelAnimation(offset);
      origin.set(offset.get());
      activationY.set(e.translationY);
      passed.set(offset.get() > travel.get() * Motion.swipeCommitFraction);
    },
    onUpdate: (e) => {
      'worklet';
      const max = travel.get();
      // Down follows the finger; up resists (the filler keeps the bottom covered).
      const delta = e.translationY - activationY.get();
      offset.set(dragFromVisible(origin.get(), delta, 0, max, Math.max(1, max), Motion.rubberBand));
      const past = offset.get() > max * Motion.swipeCommitFraction;
      if (past !== passed.get()) {
        passed.set(past);
        if (past) scheduleOnRN(haptic, 'threshold');
      }
    },
    onDeactivate: (e) => {
      'worklet';
      const max = travel.get();
      if (!e.canceled && sheetRelease(offset.get(), e.velocityY, max, Motion.swipeCommitFraction, Motion.swipeCommitVelocity)) {
        closeTo(max, Math.max(0, e.velocityY));
      } else {
        const velocity = e.canceled ? 0 : Math.min(0, e.velocityY);
        offset.set(withSpring(0, { ...Motion.snap, velocity }));
        if (!e.canceled) scheduleOnRN(haptic, 'snap');
      }
    },
  });
  const tap = useTapGesture({
    onActivate: () => {
      'worklet';
      closeTo(travel.get());
    },
  });
  // A drag wins over a tap; a tap that never moves closes the sheet.
  const grab = useExclusiveGestures(pan, tap);

  const animated = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));

  return (
    <Animated.View onLayout={onLayout} style={[style, animated]}>
      <GestureDetector gesture={grab}>
        <View
          accessible
          accessibilityRole="button"
          accessibilityLabel="Schließen"
          accessibilityActions={[{ name: 'activate' }]}
          onAccessibilityAction={() => {
            closeVersion.set(closeVersion.get() + 1);
            onDismiss();
          }}
          style={styles.grabZone}
        >
          <View style={[styles.handle, { backgroundColor: colors.handle }]} />
        </View>
      </GestureDetector>
      {children}
      {filler}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Phones: full width. Tablets and wide windows: centred, no wider than a large phone.
  width: { width: '100%', maxWidth: SheetLayout.maxWidth, alignSelf: 'center' },
  sheet: {
    borderTopLeftRadius: Radii.sheet,
    borderTopRightRadius: Radii.sheet,
    paddingHorizontal: Space.lg,
    gap: Space.md,
  },
  noHandle: {
    paddingTop: Space.xl,
  },
  grabZone: {
    // Full-width strip on top: tap closes, drag pulls the sheet. Nothing overlaps it.
    height: SheetLayout.grabZone,
    marginHorizontal: -Space.lg,
    marginBottom: -Space.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handle: {
    width: SheetLayout.handleWidth,
    height: SheetLayout.handleHeight,
    borderRadius: Radii.pill,
  },
  filler: {
    // Sheet colour below the sheet, so pulling it up never shows what is behind.
    position: 'absolute',
    left: 0,
    right: 0,
    // Not `top: '100%'`: React Native resolves that against the height minus
    // padding, so the filler covered the bottom of the content.
    bottom: -SheetLayout.filler,
    height: SheetLayout.filler,
  },
});
