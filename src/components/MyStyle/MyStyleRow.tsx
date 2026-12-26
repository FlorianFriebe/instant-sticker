import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { CaretDown, CaretUp } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import { SettingsSwitch } from '../Settings/SettingsSection';

interface MyStyleRowProps {
  label: string;
  value: string;
  on: boolean;
  onToggle: (on: boolean) => void;
  expanded: boolean;
  /** Hairline above, between two rows of a group. */
  divider: boolean;
  onPress: () => void;
  children?: React.ReactNode;
}

const CARET = 14;

/** One setting in the "Mein Stil" overview: name, value, switch; tap opens its control. */
export const MyStyleRow: React.FC<MyStyleRowProps> = ({
  label,
  value,
  on,
  onToggle,
  expanded,
  divider,
  onPress,
  children,
}) => {
  const { colors } = useTheme();
  const Caret = expanded ? CaretUp : CaretDown;
  return (
    <View style={divider ? [styles.divider, { borderTopColor: colors.line }] : null}>
      <View style={styles.row}>
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityHint="Wert ändern"
          hitSlop={Space.sm}
          style={styles.text}
        >
          <Text style={[styles.label, { color: on ? colors.textPrimary : colors.textSecondary }]}>{label}</Text>
          <View style={styles.valueRow}>
            <Text style={[styles.value, { color: colors.textSecondary }]}>{value}</Text>
            <Caret size={CARET} color={colors.textSecondary} weight="bold" />
          </View>
        </Pressable>
        <SettingsSwitch value={on} onChange={onToggle} accessibilityLabel={`${label} gehört zum Stil`} />
      </View>
      {expanded ? <View style={styles.editor}>{children}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  divider: { borderTopWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md, paddingVertical: Space.md },
  text: { flex: 1, gap: Space.xxs },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  valueRow: { flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  value: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  editor: { paddingBottom: Space.lg },
});
