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
 * One orange header surface behind the main tabs, seen where no page covers it (pulling past the first or last tab);
 * on the pages themselves HeaderShield draws the same bar above the lists. It stays in place while the
 * pages slide over it and only changes its height with the pager position, so
 * the two headers read as one bar that changes shape (also mid-swipe). The surface keeps one
 * fixed height and only moves up and down (a transform), so no frame of a swipe needs a new layout.
 */
export function HeaderMorph({ position, heights }: HeaderMorphProps) {
  const { colors } = useTheme();
  const tallest = Math.max(...heights);
  const animated = useAnimatedStyle(() => {
    const pages = heights.map((_, i) => i);
    const shifts = heights.map((h) => h - tallest);
    return { transform: [{ translateY: interpolate(position.get(), pages, shifts, 'clamp') }] };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.surface, { height: tallest, backgroundColor: colors.header }, animated]}
    />
  );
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
