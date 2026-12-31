/** Smooth drop behind the open tab of the bottom nav with the dark labels inside it; drawn by Android (NavDropView.kt), nothing elsewhere. */
import { Platform, requireNativeComponent, StyleSheet, View, type ColorValue, type ViewProps } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, type SharedValue } from 'react-native-reanimated';
import { useTheme } from '../../ThemeContext';
import { Space } from '../../theme';
import { MAIN_TABS, NavTabLabel } from '../NavTabLabel';
import { NAV_ITEM_HEIGHT, NAV_PILL_HEIGHT } from '../navMetrics';
import { NAV_DROP_OUTSET, NAV_DROP_PROBE } from './navDropMath';

interface NativeNavDropProps extends ViewProps {
  /** [left x, left width, right x, right width, row width, tab height] (dp). */
  tabs: number[];
  fill: ColorValue;
  still: boolean;
}

const NativeNavDrop = Platform.OS === 'android' ? requireNativeComponent<NativeNavDropProps>('NavDropView') : null;

/** Without the native drop the nav keeps its plain pill. */
export const hasNavDrop = NativeNavDrop !== null;

interface NavDropProps {
  /** Width of the dock with both tabs (dp). */
  width: number;
  tabs: number[];
  position: SharedValue<number>;
}

export function NavDrop({ width, tabs, position }: NavDropProps) {
  const { colors } = useTheme();
  const still = useReducedMotion();
  const probe = useAnimatedStyle(() => ({ transform: [{ translateX: position.get() * NAV_DROP_PROBE }] }));
  if (!NativeNavDrop) return null;
  const [leftX = 0, leftWidth = 0, rightX = 0, rightWidth = 0, rowWidth = 0] = tabs;
  const row = NAV_DROP_OUTSET + (width - rowWidth) / 2;
  const slots = [
    { left: row + leftX, width: leftWidth },
    { left: row + rightX, width: rightWidth },
  ];
  return (
    <NativeNavDrop
      style={{ width: width + NAV_DROP_OUTSET * 2, height: NAV_PILL_HEIGHT + NAV_DROP_OUTSET * 2 }}
      tabs={tabs}
      fill={colors.navAccent}
      still={still}
    >
      <Animated.View collapsable={false} style={[styles.probe, probe]} />
      {/* Dark labels, shown only where the drop covers them. */}
      {MAIN_TABS.map((tab, index) => (
        <View key={tab} style={[styles.slot, slots[index]]}>
          <NavTabLabel tab={tab} on />
        </View>
      ))}
    </NativeNavDrop>
  );
}

const styles = StyleSheet.create({
  probe: { position: 'absolute', left: 0, top: 0, width: 1, height: 1 },
  slot: {
    position: 'absolute',
    top: NAV_DROP_OUTSET + (NAV_PILL_HEIGHT - NAV_ITEM_HEIGHT) / 2,
    height: NAV_ITEM_HEIGHT,
    flexDirection: 'row',
    gap: Space.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
