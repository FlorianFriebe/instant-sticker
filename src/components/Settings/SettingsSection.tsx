/** Building blocks of the settings screen: a labelled card section, the divider between rows and the „An“/„Aus“ pill. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { PressableScale, toggleHaptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Radii, Space } from '../../theme';
import { Card } from '../ui';

interface SettingsSectionProps {
  /** Upper-case label above the card, e.g. "STICKER-FANG". */
  label: string;
  children: React.ReactNode;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({ label, children }) => {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <Card style={styles.card}>{children}</Card>
    </View>
  );
};

/** Hairline between two rows of a section. */
export const SettingsDivider: React.FC = () => {
  const { colors } = useTheme();
  return <View style={[styles.divider, { backgroundColor: colors.line }]} />;
};

interface SettingsSwitchProps {
  value: boolean;
  onChange: (value: boolean) => void;
  /** False for "Vibration" itself, which plays its own feedback. */
  haptics?: boolean;
  accessibilityLabel?: string;
}

/**
 * „An“ / „Aus“ instead of a small switch: one pill, orange with „An“ when on, white with „Aus“ when off
 * (like the Sticker-Magnet pill on the start page). The whole pill is the target.
 */
export const SettingsSwitch: React.FC<SettingsSwitchProps> = ({ value, onChange, haptics = true, accessibilityLabel }) => {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={() => {
        if (haptics) toggleHaptic(!value);
        onChange(!value);
      }}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value }}
      hitSlop={Space.sm}
      style={[
        styles.pill,
        value
          ? { backgroundColor: colors.accent, borderColor: colors.accent }
          : { backgroundColor: colors.card, borderColor: colors.line },
      ]}
    >
      <Text style={[styles.pillText, { color: value ? Brand.white : colors.textSecondary }]}>{value ? 'An' : 'Aus'}</Text>
    </PressableScale>
  );
};

/** Wide enough that „An“ and „Aus“ have the same size. */
const PILL_WIDTH = 56;

const styles = StyleSheet.create({
  section: {
    gap: Space.xs + 2,
  },
  label: {
    paddingHorizontal: Space.xs,
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
    letterSpacing: 0.5,
  },
  card: {
    paddingVertical: Space.xs,
  },
  divider: {
    height: 1,
  },
  pill: {
    minWidth: PILL_WIDTH,
    paddingVertical: Space.xs + 1,
    paddingHorizontal: Space.md,
    borderRadius: Radii.pill,
    borderWidth: 1,
    alignItems: 'center',
  },
  pillText: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
