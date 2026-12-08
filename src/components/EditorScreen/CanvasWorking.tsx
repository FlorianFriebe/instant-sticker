import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Brand, Colors, Fonts, FontSize, Radii, Space } from '../../theme';

interface CanvasWorkingProps {
  label: string;
}

/**
 * Pill in the middle of the editor picture while native code works on it
 * (e.g. "Hintergrund wird entfernt …"). Touches pass through to the canvas.
 */
export function CanvasWorking({ label }: CanvasWorkingProps) {
  return (
    <View pointerEvents="none" style={styles.wrap}>
      <Animated.View
        entering={FadeIn.duration(180)}
        exiting={FadeOut.duration(180)}
        style={styles.pill}
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityLiveRegion="polite"
      >
        <ActivityIndicator size="small" color={Brand.orange} />
        <Text style={styles.text}>{label}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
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
