/** One row of an editor tool tab: a small grey word on the left, then its controls side by side. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Control, Fonts, FontSize, Space } from '../../theme';
import { Text } from './Text';

interface ToolRowProps {
  /** Grey word on the left ("Schrift", "Farbe"); none = the controls start under the labels. */
  label?: string;
  children: React.ReactNode;
}

/** Label column of `Control.labelWidth`, then the controls with `Control.gap` between them. */
export function ToolRow({ label, children }: ToolRowProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Text numberOfLines={1} style={[styles.label, { color: colors.textSecondary }]}>
        {label ?? ''}
      </Text>
      <View style={styles.controls}>{children}</View>
    </View>
  );
}

/** Rows of a tool tab, `Control.rowGap` apart. */
export function ToolRows({ children }: { children: React.ReactNode }) {
  return <View style={styles.rows}>{children}</View>;
}

const styles = StyleSheet.create({
  rows: { gap: Control.rowGap },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  label: { width: Control.labelWidth, fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  controls: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: Control.gap },
});
