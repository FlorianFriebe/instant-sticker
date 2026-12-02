import React, { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: React.ReactNode;
}

/**
 * Filter or option chip; selected chips are anthracite (light) / white (dark).
 * Springs down on press, ticks, and cross-fades its fill when selected.
 */
export function Chip({ label, selected = false, onPress, icon }: ChipProps) {
  const { colors } = useTheme();
  const on = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    on.set(withTiming(selected ? 1 : 0, { duration: Motion.fadeMs }));
  }, [selected, on]);
  const fill = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.get(), [0, 1], [colors.card, colors.inverse]),
  }));
  return (
    <PressableScale
      onPress={onPress}
      disabled={!onPress}
      hapticOnPress="select"
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, fill]}
    >
      {icon}
      <Text style={[styles.label, { color: selected ? colors.inverseText : colors.textPrimary }]}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: 34,
    paddingHorizontal: Space.md + Space.xs,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs + 2,
  },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.body },
});
