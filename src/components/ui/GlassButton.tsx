import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Radii } from '../../theme';

interface GlassButtonProps {
  icon: React.ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  /** Use the variant for the orange header. */
  onAccent?: boolean;
  size?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Round translucent icon button ("glass") used in headers and on media. */
export function GlassButton({
  icon,
  onPress,
  accessibilityLabel,
  onAccent = false,
  size = 40,
  disabled = false,
  style,
}: GlassButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={4}
      style={({ pressed }) => [
        styles.base,
        {
          width: size,
          height: size,
          backgroundColor: onAccent ? colors.glassOnAccent : colors.glass,
          borderColor: onAccent ? colors.glassOnAccentBorder : colors.glassBorder,
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
