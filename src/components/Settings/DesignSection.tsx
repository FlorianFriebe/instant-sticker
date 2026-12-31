/** Settings section "DESIGN": light/dark/system, the app's colour and the vibration switch. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { CircleHalf, Moon, Sun, Vibrate } from '../../icons';
import { useHapticsSetting } from '../../motion';
import { useTheme, type AppearanceMode } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import { SegmentedTabs, type SegmentOption } from '../ui';
import { ColorWayPicker } from './ColorWayPicker';
import { SettingsRow } from '../SettingsRow';
import { SettingsDivider, SettingsSection, SettingsSwitch } from './SettingsSection';

export const DesignSection: React.FC = () => {
  const { colors, mode, setMode } = useTheme();
  const [hapticsOn, setHapticsOn] = useHapticsSetting();
  const iconColor = colors.textPrimary;
  const appearanceOptions: SegmentOption<AppearanceMode>[] = [
    { value: 'system', label: 'System', icon: <CircleHalf size={14} color={iconColor} weight="bold" /> },
    { value: 'light', label: 'Hell', icon: <Sun size={14} color={iconColor} weight="bold" /> },
    { value: 'dark', label: 'Dunkel', icon: <Moon size={14} color={iconColor} weight="bold" /> },
  ];
  return (
    <SettingsSection label="Design">
      <View style={styles.appearance}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Erscheinungsbild</Text>
        <SegmentedTabs options={appearanceOptions} value={mode} onChange={setMode} height={36} />
      </View>
      <SettingsDivider />
      <ColorWayPicker />
      <SettingsDivider />
      <SettingsRow
        icon={<Vibrate size={18} color={iconColor} weight="bold" />}
        title="Vibration"
        subtitle="Dezentes Feedback beim Ziehen, Einrasten und Speichern."
        right={<SettingsSwitch accessibilityLabel="Vibration" value={hapticsOn} onChange={setHapticsOn} haptics={false} />}
      />
    </SettingsSection>
  );
};

const styles = StyleSheet.create({
  appearance: {
    gap: Space.sm + 2,
    paddingVertical: Space.md,
  },
  title: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.lg,
  },
});
