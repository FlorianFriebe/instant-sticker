/** Leaves a dashed placeholder in the grid and glides the sticker back when a drag ends. */
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { glide } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Radii } from '../../theme';

export function StickerDragGap({ visible }: { visible: boolean }) {
  const { colors } = useTheme();
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(glide(visible ? 1 : 0));
  }, [progress, visible]);
  const style = useAnimatedStyle(() => ({ opacity: progress.get() }));
  return <Animated.View pointerEvents="none" style={[styles.gap, style, { backgroundColor: colors.control, borderColor: colors.textSecondary }]} />;
}

const styles = StyleSheet.create({
  gap: { ...StyleSheet.absoluteFill, borderRadius: Radii.md, borderStyle: 'dashed', borderWidth: 2 },
});
