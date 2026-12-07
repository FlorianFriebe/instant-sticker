/** Building blocks of the settings screen: a labelled card section, the divider between rows and the orange switch. */
import React from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { Text } from '../ui/Text';
import { toggleHaptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Space } from '../../theme';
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
}

/** Switch with the toggle haptic, orange when on. */
export const SettingsSwitch: React.FC<SettingsSwitchProps> = ({ value, onChange, haptics = true }) => {
  const { colors } = useTheme();
  return (
    <Switch
      value={value}
      onValueChange={(v) => {
        if (haptics) toggleHaptic(v);
        onChange(v);
      }}
      trackColor={{ false: colors.segment, true: colors.accent }}
      thumbColor={Brand.white}
    />
  );
};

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
});
