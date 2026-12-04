import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../ThemeContext';
import { Motion, Radii } from '../theme';
import type { MainTab } from './BottomNav';
import { MAIN_HEADER_HEIGHT } from './CreateTab/MainHeader';
import { PACKS_HEADER_HEIGHT } from './PacksTab/PackListView';

const HEADER_HEIGHT: Record<MainTab, number> = {
  create: MAIN_HEADER_HEIGHT,
  packs: PACKS_HEADER_HEIGHT,
};

interface TabHeaderBackdropProps {
  active: MainTab;
}

/**
 * Header colour behind the tab content. A new tab fades in from transparent
 * (TabContent); without this the top showed the grey page colour for a moment
 * instead of staying orange.
 */
export function TabHeaderBackdrop({ active }: TabHeaderBackdropProps) {
  const { colors } = useTheme();
  const height = useSharedValue(HEADER_HEIGHT[active]);
  useEffect(() => {
    height.set(withSpring(HEADER_HEIGHT[active], Motion.heavy));
  }, [active, height]);
  const animated = useAnimatedStyle(() => ({ height: height.get() }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.backdrop, { backgroundColor: colors.header }, animated]}
    />
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    borderBottomLeftRadius: Radii.sheet,
    borderBottomRightRadius: Radii.sheet,
  },
});
