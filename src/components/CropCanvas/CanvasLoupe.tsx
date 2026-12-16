/** Shared circular loupe frame for sampling colours and magnifying the crop. */
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import { Colors, Elevation, LoupeLayout, Radii } from '../../theme';
import type { ReactNode } from 'react';

interface CanvasLoupeProps {
  size: number;
  style?: StyleProp<AnimatedStyle<ViewStyle>>;
  children?: ReactNode;
}

export function CanvasLoupe({ size, style, children }: CanvasLoupeProps) {
  return (
    <Animated.View pointerEvents="none" style={[styles.shell, { width: size, height: size }, style]}>
      <View style={styles.window}>{children}</View>
      <View style={styles.rim} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shell: { position: 'absolute', borderRadius: Radii.pill, boxShadow: Elevation.loupe },
  window: { ...StyleSheet.absoluteFill, overflow: 'hidden', borderRadius: Radii.pill },
  rim: { ...StyleSheet.absoluteFill, borderRadius: Radii.pill, borderWidth: LoupeLayout.rim, borderColor: Colors.white },
});
