/** Big button at the bottom of the save card ("In … speichern", "Ersetzen"). */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { Text } from '../ui/Text';
import { SAVE_BUTTON } from './saveFlowLayout';

interface FlowButtonProps {
  label: string;
  icon: (color: string) => React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
}

export function FlowButton({ label, icon, onPress, disabled = false }: FlowButtonProps) {
  const { colors } = useTheme();
  return (
    <View style={disabled && styles.disabled}>
      <PressableScale
        onPress={onPress}
        disabled={disabled}
        pressedScale={Motion.pressScaleDeep}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        style={[styles.button, { backgroundColor: colors.accent }]}
      >
        {icon(colors.accentOn)}
        <Text numberOfLines={1} ellipsizeMode="middle" style={[styles.label, { color: colors.accentOn }]}>{label}</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  disabled: { opacity: 0.4 },
  button: {
    height: SAVE_BUTTON,
    borderRadius: Radii.pill,
    paddingHorizontal: Space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  label: { flexShrink: 1, fontFamily: Fonts.semibold, fontSize: FontSize.xl },
});
