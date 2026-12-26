import React from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from './Text';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Motion, Radii, Space } from '../../theme';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'text';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  /** 52 = main action at the bottom of a sheet, 40 = inline. */
  height?: 52 | 40;
  /** More side padding, for a lone centred button. */
  wide?: boolean;
  /** Layout of the button (margins, flex); the pressed scale applies inside it. */
  style?: StyleProp<ViewStyle>;
}

/** Pill button: orange primary, neutral secondary, red danger, or plain text. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  height = 52,
  wide = false,
  style,
}: ButtonProps) {
  const { colors } = useTheme();
  const bg =
    variant === 'primary'
      ? colors.accent
      : variant === 'danger'
        ? colors.dangerFill
        : variant === 'secondary'
          ? colors.segment
          : 'transparent';
  const fg = variant === 'danger' ? Brand.white : variant === 'primary' ? colors.accentOn : colors.textPrimary;
  return (
    // The outer view carries the caller's layout and the disabled look; the
    // pressable inside gives way when pressed (large buttons deeply, D2).
    <View style={[style, disabled && styles.disabled]}>
      <PressableScale
        onPress={onPress}
        disabled={disabled || loading}
        pressedScale={height === 52 ? Motion.pressScaleDeep : Motion.pressScale}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: disabled || loading }}
        style={[styles.base, wide && styles.wide, { height, backgroundColor: bg }]}
      >
        {loading ? (
          <ActivityIndicator color={fg} size="small" />
        ) : (
          <View style={styles.row}>
            {icon}
            <Text
              numberOfLines={1}
              style={[styles.label, { color: fg, fontSize: height === 52 ? FontSize.lg : FontSize.body }]}
            >
              {label}
            </Text>
          </View>
        )}
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  disabled: { opacity: 0.4 },
  wide: { paddingHorizontal: Space.xl },
  base: {
    borderRadius: Radii.pill,
    paddingHorizontal: Space.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  label: { fontFamily: Fonts.semibold },
});
