import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { FilterControl, Fonts, FontSize, Motion, Radii, Space } from '../../theme';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: React.ReactNode | ((foreground: string) => React.ReactNode);
  /** Icon-only filter action; the label remains available to TalkBack. */
  iconOnly?: boolean;
  /** A secondary filter (for example a date range) is active. */
  marked?: boolean;
  /** Dense wrapping rows inside a non-scrolling sheet. */
  compact?: boolean;
}

/**
 * Filter or option chip; selected chips are anthracite (light) / white (dark).
 * Uses the editor's control shape and colours, with interrupted selection fades.
 */
export function Chip({ label, selected = false, onPress, icon, iconOnly = false, marked = false, compact = false }: ChipProps) {
  const { colors } = useTheme();
  const on = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    on.set(withTiming(selected ? 1 : 0, { duration: Motion.fadeMs }));
  }, [selected, on]);
  // Compact chips sit in a white sheet like editor buttons; bar chips sit on the page background.
  const idle = compact ? colors.control : colors.filterIdle;
  const fill = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.get(), [0, 1], [idle, colors.controlOn]),
  }));
  const foreground = selected ? colors.controlOnText : colors.textPrimary;
  return (
    <PressableScale
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled: !onPress }}
      hitSlop={compact ? undefined : { top: FilterControl.touchInset, bottom: FilterControl.touchInset, left: 0, right: 0 }}
      style={[styles.chip, iconOnly && styles.action, fill]}
    >
      {typeof icon === 'function' ? icon(foreground) : icon}
      {!iconOnly && <Text numberOfLines={1} style={[styles.label, { color: foreground }]}>{label}</Text>}
      {marked && <View pointerEvents="none" style={[styles.dot, { backgroundColor: colors.accent }]} />}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: FilterControl.height,
    minWidth: FilterControl.touchSize,
    paddingHorizontal: Space.md,
    borderRadius: Radii.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  action: { width: FilterControl.touchSize, paddingHorizontal: 0 },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.body },
  dot: {
    position: 'absolute',
    top: Space.xs,
    right: Space.xs,
    width: Space.sm,
    height: Space.sm,
    borderRadius: Radii.pill,
  },
});
