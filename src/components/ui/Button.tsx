import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';

export type ButtonVariant = 'primary' | 'secondary' | 'text';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  /** 52 = main action at the bottom of a sheet, 40 = inline. */
  height?: 52 | 40;
  style?: StyleProp<ViewStyle>;
}

/** Pill button: orange primary, neutral secondary, or plain text. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  height = 52,
  style,
}: ButtonProps) {
  const { colors } = useTheme();
  const bg =
    variant === 'primary' ? colors.accent : variant === 'secondary' ? colors.segment : 'transparent';
  const fg = variant === 'primary' ? colors.accentOn : colors.textPrimary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.base,
        { height, backgroundColor: pressed && variant === 'primary' ? colors.accentPressed : bg },
        { opacity: disabled ? 0.4 : pressed && variant !== 'primary' ? 0.7 : 1 },
        style,
      ]}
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
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radii.pill,
    paddingHorizontal: Space.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  label: { fontFamily: Fonts.semibold },
});
