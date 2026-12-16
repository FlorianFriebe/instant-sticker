/** The two kinds of entries of the element menu: quick buttons (icon over word) and whole-row switches. */
import type React from 'react';
import { StyleSheet } from 'react-native';
import { CaretRight } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import { Text } from '../../ui/Text';

const QUICK_HEIGHT = 40;
const ROW_HEIGHT = 36;

interface QuickProps {
  label: string;
  icon: (color: string) => React.ReactNode;
  onPress: () => void;
  on?: boolean;
  color?: string;
  disabled?: boolean;
}

/** Icon over a word; as wide as its word needs. */
export function Quick({ label, icon, onPress, on = false, color, disabled = false }: QuickProps) {
  const { colors } = useTheme();
  const fg = on ? colors.controlOnText : (color ?? colors.textPrimary);
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on, disabled }}
      style={[styles.quickButton, { backgroundColor: on ? colors.controlOn : colors.control, opacity: disabled ? 0.4 : 1 }]}
    >
      {icon(fg)}
      <Text numberOfLines={1} style={[styles.quickLabel, { color: fg }]}>
        {label}
      </Text>
    </PressableScale>
  );
}

interface RowProps {
  label: string;
  icon: (color: string) => React.ReactNode;
  onPress: () => void;
  on?: boolean;
  more?: boolean;
  role?: 'switch';
}

/** One line of the menu; a switch lights up as a whole (orange tint) instead of an on/off pill. */
export function Row({ label, icon, onPress, on = false, more = false, role }: RowProps) {
  const { colors } = useTheme();
  const fg = on ? colors.selection : colors.textPrimary;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole={role ?? 'button'}
      accessibilityLabel={label}
      accessibilityState={role ? { checked: on } : undefined}
      style={[styles.row, { backgroundColor: on ? colors.accentSurface : colors.card }]}
    >
      {icon(fg)}
      <Text numberOfLines={1} style={[styles.rowLabel, { color: fg }]}>
        {label}
      </Text>
      {more ? <CaretRight size={14} color={colors.textSecondary} weight="bold" /> : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  quickButton: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 'auto',
    height: QUICK_HEIGHT,
    borderRadius: Radii.control,
    paddingHorizontal: Space.sm,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xxs,
  },
  quickLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.tiny },
  row: {
    height: ROW_HEIGHT,
    borderRadius: Radii.control,
    paddingHorizontal: Space.sm + Space.xxs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm + Space.xxs,
  },
  rowLabel: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.body },
});
