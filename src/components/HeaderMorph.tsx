import { StyleSheet } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useTheme } from '../ThemeContext';
import { Radii } from '../theme';

interface HeaderMorphProps {
  /** Pager position in pages (TabPager). */
  position: SharedValue<number>;
  /** Header height of each page, in page order. */
  heights: readonly number[];
}

/**
 * One orange header surface behind the main tabs. It stays in place while the
 * pages slide over it and only changes its height with the pager position, so
 * the two headers read as one bar that changes shape (also mid-swipe).
 */
export function HeaderMorph({ position, heights }: HeaderMorphProps) {
  const { colors } = useTheme();
  const animated = useAnimatedStyle(() => {
    const pages = heights.map((_, i) => i);
    return { height: interpolate(position.get(), pages, heights as number[], 'clamp') };
  });
  return <Animated.View pointerEvents="none" style={[styles.surface, { backgroundColor: colors.header }, animated]} />;
}

const styles = StyleSheet.create({
  surface: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    borderBottomLeftRadius: Radii.sheet,
    borderBottomRightRadius: Radii.sheet,
  },
});
