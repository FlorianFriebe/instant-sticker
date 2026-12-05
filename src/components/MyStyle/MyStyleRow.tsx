import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { CaretDown, CaretUp } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Radii, Space } from '../../theme';

interface MyStyleRowProps {
  label: string;
  value: string;
  on: boolean;
  onToggle: (on: boolean) => void;
  /** Rows whose value can change here open an editor below them. */
  expandable: boolean;
  expanded: boolean;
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
  expandable,
  expanded,
  onPress,
  children,
}) => {
  const { colors } = useTheme();
  const Caret = expanded ? CaretUp : CaretDown;
  return (
    <View
      style={[
        styles.wrap,
        { borderBottomColor: colors.line, backgroundColor: expanded ? colors.accentSurface : 'transparent' },
      ]}
    >
      <View style={styles.row}>
        <Pressable
          onPress={onPress}
          disabled={!expandable}
          accessibilityRole={expandable ? 'button' : undefined}
          accessibilityHint={expandable ? 'Wert ändern' : undefined}
          style={styles.text}
        >
          <Text style={[styles.label, { color: on ? colors.textPrimary : colors.textSecondary }]}>{label}</Text>
          <View style={styles.valueRow}>
            <Text style={[styles.value, { color: colors.textSecondary }]}>{value}</Text>
            {expandable ? <Caret size={CARET} color={colors.textSecondary} weight="bold" /> : null}
          </View>
        </Pressable>
        <Switch
          value={on}
          onValueChange={onToggle}
          accessibilityLabel={`${label} gehört zum Stil`}
          trackColor={{ false: colors.segment, true: colors.accent }}
          thumbColor={Brand.white}
        />
      </View>
      {expanded ? <View style={styles.editor}>{children}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  // The open row is tinted, so it is clear which value the ruler below changes.
  wrap: { borderBottomWidth: StyleSheet.hairlineWidth, marginHorizontal: -Space.sm, paddingHorizontal: Space.sm, borderRadius: Radii.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md, paddingVertical: Space.md },
  text: { flex: 1, gap: Space.xxs },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  valueRow: { flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  value: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  editor: { paddingBottom: Space.lg },
});
