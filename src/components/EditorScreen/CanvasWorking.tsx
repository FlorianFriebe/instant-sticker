/**
 * Pill in the middle of the editor picture while native code works on it
 * (e.g. "Hintergrund wird entfernt …"), paired with a subtle clipped light wave.
 * Touches pass through to the canvas.
 */
import { useEffect } from 'react';
import { ActivityIndicator, type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeOut,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../ThemeContext';
import { Colors, Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { Text } from '../ui/Text';

interface CanvasWorkingProps {
  label: string;
}

const BEAM_WIDTH = 96;
const BEAM_TILT_DEG = '14deg';
const DEFAULT_SCAN_SPAN = 360;

export function CanvasWorking({ label }: CanvasWorkingProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const canvasWidth = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      cancelAnimation(progress);
      progress.set(0);
      return;
    }
    progress.set(0);
    progress.set(
      withRepeat(
        withTiming(1, { duration: Motion.cutoutScanMs, easing: Easing.inOut(Easing.sin) }),
        -1,
        false
      )
    );
    return () => cancelAnimation(progress);
  }, [reduceMotion, progress]);

  const beamStyle = useAnimatedStyle(() => {
    const w = canvasWidth.get() > 0 ? canvasWidth.get() : DEFAULT_SCAN_SPAN;
    const travel = w + BEAM_WIDTH * 2;
    const tx = interpolate(progress.get(), [0, 1], [-BEAM_WIDTH * 1.5, -BEAM_WIDTH * 1.5 + travel]);
    return {
      transform: [{ translateX: tx }, { rotate: BEAM_TILT_DEG }, { scaleY: 1.8 }],
    };
  });

  const handleLayout = (e: LayoutChangeEvent) => {
    canvasWidth.set(e.nativeEvent.layout.width);
  };

  return (
    <View pointerEvents="none" style={styles.wrap} onLayout={handleLayout} testID="canvas-working-overlay">
      {!reduceMotion ? (
        <Animated.View
          pointerEvents="none"
          testID="cutout-scan-beam"
          style={[styles.beam, { backgroundColor: colors.glint }, beamStyle]}
        />
      ) : null}
      <Animated.View
        entering={reduceMotion ? undefined : FadeIn.duration(Motion.fadeMs)}
        exiting={reduceMotion ? undefined : FadeOut.duration(Motion.fadeMs)}
        style={styles.pill}
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityLiveRegion="polite"
      >
        <ActivityIndicator size="small" color={colors.accentOnMedia} />
        <Text style={styles.text}>{label}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFill,
    borderRadius: Radii.card,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  beam: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: BEAM_WIDTH,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.sm,
    borderRadius: Radii.pill,
    backgroundColor: Colors.overlay,
  },
  text: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, color: Colors.white },
});
