/** The big orange button of "Freistellen": one tap cuts out what was found. */
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Sparkle } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Colors, Fonts, FontSize, Radii, Space } from '../../../theme';
import { useControl, useToolCards } from '../../ui/controlSize';
import { Text } from '../../ui/Text';

interface CutButtonProps {
  label: string;
  /** Small line under the label. */
  hint: string;
  busy: boolean;
  /** Nothing was found: grey, does nothing. */
  disabled?: boolean;
  /** Rows of the tool grid it is high. */
  rows: number;
  onPress: () => void;
}

export function CutButton({ label, hint, busy, disabled = false, rows, onPress }: CutButtonProps) {
  const { colors } = useTheme();
  const c = useControl();
  const cards = useToolCards();
  const color = disabled ? colors.textSecondary : Colors.white;
  return (
    <PressableScale
      onPress={onPress}
      disabled={busy || disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled: busy || disabled }}
      style={[
        styles.button,
        cards ? styles.fill : { height: rows * c.height + (rows - 1) * c.rowGap },
        { backgroundColor: disabled ? colors.control : colors.accent },
      ]}
    >
      <View style={styles.line}>
        {busy ? <ActivityIndicator size="small" color={color} /> : <Sparkle size={ICON} color={color} weight="fill" />}
        <Text style={[styles.label, { color }]} numberOfLines={1}>{label}</Text>
      </View>
      <Text style={[styles.hint, { color }]} numberOfLines={2}>{hint}</Text>
    </PressableScale>
  );
}

const ICON = 20;

const styles = StyleSheet.create({
  button: { borderRadius: Radii.control, alignItems: 'center', justifyContent: 'center', gap: Space.xs, paddingHorizontal: Space.md },
  fill: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  label: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, textAlign: 'center' },
});
