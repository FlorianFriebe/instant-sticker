/** One row of an editor tool tab: a small grey word on the left, then its controls side by side. */
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Control, Fonts, FontSize, Space } from '../../theme';
import { Text } from './Text';
import { tabletRowHeight } from '../EditorScreen/toolBudget';
import { OneColumn, useControl, useControlColumns, useToolCards } from './controlSize';

interface ToolRowProps {
  /** Grey word on the left ("Schrift", "Farbe"); none = the controls start under the labels. */
  label?: string;
  /** Reserves a full control row for content shorter than an editor button. */
  grid?: boolean;
  span?: number;
  children: React.ReactNode;
}

/** Label column of `Control.labelWidth`, then the controls with `Control.gap` between them. */
export function ToolRow({ label, grid, span = 1, children }: ToolRowProps) {
  const { colors } = useTheme();
  const c = useControl();
  const cards = useToolCards();
  return (
    <View style={[styles.row, (grid || span > 1 || cards) && { minHeight: span * c.height + (span - 1) * c.rowGap }]}>
      <Text numberOfLines={1} style={[styles.label, { width: c.labelWidth, color: colors.textSecondary }]}>
        {label ?? ''}
      </Text>
      <View style={[styles.controls, { gap: c.gap }]}>
        {span > 1 ? <OneColumn rowHeight={span * c.height + (span - 1) * c.rowGap}>{children}</OneColumn> : children}
      </View>
    </View>
  );
}

/**
 * Rows of a tool tab, `Control.rowGap` apart. On a tablet upright (two columns) the rows
 * fill a left and a right column, so the wide sheet stays low and both thumbs reach.
 */
export function ToolRows({ children, rowUnits }: { children: React.ReactNode; rowUnits?: number }) {
  const c = useControl();
  const columns = useControlColumns();
  const cards = useToolCards();
  const [height, setHeight] = useState(0);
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
  if (cards) {
    const rowHeight = tabletRowHeight(height, rowUnits);
    return <View style={[styles.rows, styles.cardRows, { gap: c.rowGap }]} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      <OneColumn rowHeight={rowHeight}>{children}</OneColumn>
    </View>;
  }
  return <View style={[styles.rows, { gap: c.rowGap }]}>{children}</View>;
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
