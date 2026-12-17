/** One row of an editor tool tab: a small grey word on the left, then its controls side by side. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Control, Fonts, FontSize, Space } from '../../theme';
import { Text } from './Text';
import { useControl, useControlColumns, useToolCards } from './controlSize';

interface ToolRowProps {
  /** Grey word on the left ("Schrift", "Farbe"); none = the controls start under the labels. */
  label?: string;
  /** Reserves a full control row for content shorter than an editor button. */
  grid?: boolean;
  children: React.ReactNode;
}

/** Label column of `Control.labelWidth`, then the controls with `Control.gap` between them. */
export function ToolRow({ label, grid, children }: ToolRowProps) {
  const { colors } = useTheme();
  const c = useControl();
  return (
    <View style={[styles.row, grid && { minHeight: c.height }]}>
      <Text numberOfLines={1} style={[styles.label, { width: c.labelWidth, color: colors.textSecondary }]}>
        {label ?? ''}
      </Text>
      <View style={[styles.controls, { gap: c.gap }]}>{children}</View>
    </View>
  );
}

/**
 * Rows of a tool tab, `Control.rowGap` apart. On a tablet upright (two columns) the rows
 * fill a left and a right column, so the wide sheet stays low and both thumbs reach.
 */
export function ToolRows({ children }: { children: React.ReactNode }) {
  const c = useControl();
  const columns = useControlColumns();
  const cards = useToolCards();
  if (columns === 2) {
    const rows = React.Children.toArray(children).filter(Boolean);
    const half = Math.ceil(rows.length / 2);
    return (
      <View style={[styles.twoCols, { columnGap: Space.xl }]}>
        <View style={[styles.col, { gap: c.rowGap }]}>{rows.slice(0, half)}</View>
        <View style={[styles.col, { gap: c.rowGap }]}>{rows.slice(half)}</View>
      </View>
    );
  }
  return <View style={[styles.rows, cards && styles.cardRows, { gap: c.rowGap }]}>{children}</View>;
}

const styles = StyleSheet.create({
  rows: { gap: Control.rowGap },
  cardRows: { flex: 1, justifyContent: "space-between" },
  twoCols: { flexDirection: 'row', alignItems: 'flex-start' },
  col: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  label: { width: Control.labelWidth, fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  controls: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: Control.gap },
});
