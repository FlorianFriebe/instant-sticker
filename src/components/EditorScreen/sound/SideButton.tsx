/** Round button with its word below, left and right of the microphone; the held microphone can be slid onto it. */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, SoundLayout, Space } from '../../../theme';
import { Text } from '../../ui/Text';

interface SideButtonProps {
  label: string;
  accessibilityLabel: string;
  icon: (color: string) => ReactNode;
  size: number;
  /** Distance of its middle from the middle of the recorder; negative = left. */
  offset: number;
  /** Middle of the round button, from the top of the recorder. */
  middle: number;
  /** The microphone lies on it: the word would stick out below. */
  covered?: boolean;
  /** Hands-free is on. */
  selected?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export function SideButton({ label, accessibilityLabel, icon, size, offset, middle, covered = false, selected = false, disabled = false, onPress }: SideButtonProps) {
  const { colors } = useTheme();
  return (
    <View pointerEvents="box-none" style={[styles.place, { top: middle - size / 2, transform: [{ translateX: offset }] }]}>
      <PressableScale accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled, selected }}
        disabled={disabled} onPress={onPress} style={styles.button}>
        <View style={[styles.round, { width: size, height: size, backgroundColor: selected ? colors.controlOn : colors.segmentOn }]}>
          {icon(selected ? colors.controlOnText : colors.textPrimary)}
        </View>
        <Text numberOfLines={1} style={[styles.label, { color: colors.textPrimary }, covered && styles.covered]}>{label}</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  button: { width: SoundLayout.sideColumn, alignItems: 'center', gap: Space.xs },
  round: { borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
  covered: { opacity: 0 },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
});
