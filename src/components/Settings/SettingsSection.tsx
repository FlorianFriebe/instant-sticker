/** Building blocks of the settings screen: a labelled card section, the divider between rows and the animated on/off switch. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { PressableScale, quickGlide, toggleHaptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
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

const THUMB_SIZE = 20;
const THUMB_TRAVEL = 16;

/** Passive drawing reused by toggle rows and quick tiles with their own press target. */
export function SettingsToggleTrack({ value }: { value: boolean }) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(value ? 1 : 0);
  React.useEffect(() => {
    const target = value ? 1 : 0;
    progress.set(reduceMotion ? target : quickGlide(target));
  }, [progress, value, reduceMotion]);
  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.get(), [0, 1], [colors.control, colors.accent]),
    borderColor: interpolateColor(progress.get(), [0, 1], [colors.handle, colors.accent]),
  }));
  const thumbStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.get(), [0, 1], [colors.textSecondary, colors.accentOn]),
    transform: [{ translateX: progress.get() * THUMB_TRAVEL }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.track, trackStyle]}>
      <Animated.View style={[styles.thumb, thumbStyle]} />
    </Animated.View>
  );
}

export const SettingsSwitch: React.FC<SettingsSwitchProps> = ({ value, onChange, haptics = true, accessibilityLabel }) => (
  <PressableScale
    onPress={() => {
      if (haptics) toggleHaptic(!value);
      onChange(!value);
    }}
    accessibilityRole="switch"
    accessibilityLabel={accessibilityLabel}
    accessibilityState={{ checked: value }}
    hitSlop={Space.sm}
  >
    <SettingsToggleTrack value={value} />
  </PressableScale>
);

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
  track: {
    width: THUMB_SIZE + THUMB_TRAVEL + Space.xs * 2,
    height: THUMB_SIZE + Space.xs * 2,
    justifyContent: 'center',
    paddingHorizontal: Space.xs - 1,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  thumb: { width: THUMB_SIZE, height: THUMB_SIZE, borderRadius: Radii.pill },
});
