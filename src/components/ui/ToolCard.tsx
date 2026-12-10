/**
 * Tablet editor cards: every part of a tool tab (Zuschnitt, Drehen, Rundung …) in its own grey card
 * with an orange icon, its name and its value, all visible at once instead of a dial or sub-tabs.
 * On phones (no `cards` in ControlSizeProvider) a card shows only its content.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space } from '../../theme';
import { OneColumn, useControlColumns, useToolCards } from './controlSize';
import { Text } from './Text';

interface ToolCardProps {
  title: string;
  /** Icon in the given colour (orange). */
  icon?: (color: string) => React.ReactNode;
  /** Current value on the right ("12 %", "Aus"). */
  value?: string;
  children: React.ReactNode;
}

export function ToolCard({ title, icon, value, children }: ToolCardProps) {
  const { colors } = useTheme();
  const cards = useToolCards();
  // Upright (two columns) the cards stretch to fill the fixed sheet; across they keep their height
  // and sit a little tighter, so four cards fit below each other in the side panel.
  const grow = useControlColumns() === 2;
  if (!cards) return <>{children}</>;
  return (
    <View style={[styles.card, grow ? styles.grow : styles.dense, { backgroundColor: colors.toolCard }]}>
      <View style={styles.head}>
        {icon ? icon(colors.accent) : null}
        <Text accessibilityRole="header" numberOfLines={1} style={[styles.title, { color: colors.textPrimary }]}>
          {title}
        </Text>
        {value ? (
          <Text numberOfLines={1} style={[styles.value, { color: colors.accent }]}>
            {value}
          </Text>
        ) : null}
      </View>
      <OneColumn>{children}</OneColumn>
    </View>
  );
}

/**
 * Cards of one tab. Upright: two columns side by side (first, third … left), each card stretches so
 * the columns fill the fixed sheet; a single card fills the width. Across (side panel, one column):
 * the cards below each other.
 */
export function ToolCardGrid({ children }: { children: React.ReactNode }) {
  const items = React.Children.toArray(children).filter(Boolean);
  const columns = useControlColumns();
  if (columns === 1) return <View style={styles.list}>{items}</View>;
  if (items.length < 2) return <View style={styles.grid}>{items}</View>;
  const left = items.filter((_, i) => i % 2 === 0);
  const right = items.filter((_, i) => i % 2 === 1);
  return (
    <View style={styles.grid}>
      <View style={styles.col}>{left}</View>
      <View style={styles.col}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flex: 1, flexDirection: 'row', gap: Space.md },
  col: { flex: 1, minWidth: 0, gap: Space.md },
  list: { gap: Space.sm },
  card: { borderRadius: Radii.lg, padding: Space.md, gap: Control.rowGap },
  grow: { flexGrow: 1 },
  dense: { paddingVertical: Space.sm, gap: Space.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  title: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.md },
  value: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
