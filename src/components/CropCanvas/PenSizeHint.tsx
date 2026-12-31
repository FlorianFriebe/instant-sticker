/** "Größe" of the "Freistellen" pen: while the ruler moves, the pen shows in the middle of the canvas as big as it paints. */
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay } from 'react-native-reanimated';
import { quickGlide } from '../../motion';
import { Colors, Motion, Radii } from '../../theme';
import { useTheme } from '../../ThemeContext';

interface PenSizeHintProps {
  /** Pen diameter on screen (dp). */
  size: number;
  erase: boolean;
  /** The ruler is moving or held. */
  visible: boolean;
}

const RIM = 2;

export function PenSizeHint({ size, erase, visible }: PenSizeHintProps) {
  const { colors } = useTheme();
  const opacity = useSharedValue(0);
  useEffect(() => {
    // Letting go: it stays for a glance, then fades.
    opacity.set(visible ? 1 : withDelay(Motion.penSizeHoldMs, quickGlide(0)));
  }, [visible, opacity]);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View pointerEvents="none" testID="pen-size-hint" style={[styles.center, fade]}>
      <PenRing size={size} fill={erase ? Colors.brushErase : colors.accentOnMedia} />
    </Animated.View>
  );
}

/** The pen's outline: white with a dark rim, so it shows on every photo. */
export function PenRing({ size, fill }: { size: number; fill?: string }) {
  return (
    <View style={[styles.ring, { width: size, height: size }]}>
      {fill ? <View style={[StyleSheet.absoluteFill, styles.round, styles.fill, { backgroundColor: fill }]} /> : null}
      <View style={[styles.rim, styles.round]} />
      <View style={[StyleSheet.absoluteFill, styles.round, styles.white]} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  ring: { alignItems: 'center', justifyContent: 'center' },
  round: { borderRadius: Radii.pill },
  fill: { opacity: 0.55 },
  rim: { position: 'absolute', left: -1, top: -1, right: -1, bottom: -1, borderWidth: RIM + 2, borderColor: Colors.overlaySoft },
  white: { borderWidth: RIM, borderColor: Colors.white },
});
