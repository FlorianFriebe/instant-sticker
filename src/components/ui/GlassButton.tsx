import React from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Radii } from '../../theme';
import { PressableScale } from '../../motion';

interface GlassButtonProps {
  icon: React.ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  /** On the orange header: a white circle for an orange, solid icon (`colors.headerIcon`). */
  onAccent?: boolean;
  size?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Round icon button: translucent ("glass") on media and pages, a solid white circle on the orange header. */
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
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={4}
      style={[
        styles.base,
        {
          width: size,
          height: size,
          backgroundColor: onAccent ? colors.headerIconSurface : colors.glass,
          borderColor: onAccent ? colors.headerIconBorder : colors.glassBorder,
          opacity: disabled ? 0.4 : 1,
        },
        style,
      ]}
    >
      {icon}
    </PressableScale>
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
