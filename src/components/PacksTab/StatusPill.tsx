import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { Check } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';

interface StatusPillProps {
  active: boolean;
  activeLabel: string;
  pendingLabel: string;
}

/** Small WhatsApp status pill: green when the pack is in WhatsApp, neutral otherwise. */
export const StatusPill: React.FC<StatusPillProps> = ({ active, activeLabel, pendingLabel }) => {
  const { colors } = useTheme();
  const fg = active ? colors.success : colors.textSecondary;
  return (
    <View style={[styles.pill, { backgroundColor: active ? colors.successSurface : colors.segment }]}>
      {active && <Check size={12} color={fg} weight="bold" />}
      <Text style={[styles.text, { color: fg }]}>{active ? activeLabel : pendingLabel}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    paddingHorizontal: Space.sm + 2,
    paddingVertical: Space.xs + 1,
    borderRadius: Radii.md,
    flexShrink: 0,
  },
  text: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
  },
});
