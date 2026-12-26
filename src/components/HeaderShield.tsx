/** Orange surface of a main tab's header, drawn above the lists so its round corners cut them off. */
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { usePagerPlace } from '../motion';
import { useTheme } from '../ThemeContext';
import { Radii } from '../theme';

/**
 * Every main tab draws this surface between its list and its header buttons. While the pages slide it moves against
 * its page, so it stands still on the screen: each page shows its part of the same bar and only the buttons slide.
 */
export function HeaderShield({ height }: { height: number }) {
  const { colors } = useTheme();
  const place = usePagerPlace();
  const still = useAnimatedStyle(() => ({
    transform: [{ translateX: place ? (place.position.get() - place.index) * place.width.get() : 0 }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.surface, { height, backgroundColor: colors.header }, still]} />
  );
}

const styles = StyleSheet.create({
  surface: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    borderBottomLeftRadius: Radii.sheet,
    borderBottomRightRadius: Radii.sheet,
  },
});
