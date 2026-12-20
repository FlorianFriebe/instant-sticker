/**
 * Tablet editor cards: every part of a tool tab (Zuschnitt, Drehen, Rundung …) in its own grey card
 * with an orange icon, name and current value, two cards per page.
 * On phones (no `cards` in ControlSizeProvider) a card shows only its content.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space, WideControl } from '../../theme';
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
  const across = useControlColumns() === 1;
  // The card height is the same in both orientations.
  if (!cards) return <>{children}</>;
  return (
    <View testID="tool-card" style={[styles.card, !across && styles.wide, { backgroundColor: colors.toolCard }]}>
      <View style={styles.head}>
        {icon ? icon(colors.accent) : null}
        <Text accessibilityRole="header" numberOfLines={1} style={[styles.title, { color: colors.textPrimary }]}>
          {title}
        </Text>
        {value ? (
          <Text numberOfLines={1} style={[styles.value, { color: colors.accentText }]}>
            {value}
          </Text>
        ) : null}
      </View>
      <View style={styles.body}><OneColumn>{children}</OneColumn></View>
    </View>
  );
}

/**
 * One page of cards, side by side upright and stacked in the side panel.
 */
export function ToolCardGrid({ children, paged = false }: { children: React.ReactNode; paged?: boolean }) {
  const items = React.Children.toArray(children).filter(Boolean);
  const columns = useControlColumns();
  if (columns === 1) return <View style={[styles.list, !paged && styles.unpaged]}>{items}</View>;
  return <View style={[styles.grid, !paged && styles.unpaged]}>{items}</View>;
}

const styles = StyleSheet.create({
  unpaged: { marginBottom: Space.lg + Space.xs },
  grid: { flex: 1, flexDirection: 'row', gap: Space.md },
  list: { flex: 1, gap: Space.md },
  card: { flex: 1, minWidth: 0, borderRadius: Radii.lg, padding: Space.md, gap: WideControl.rowGap },
  wide: { flex: 1 },
  body: { flex: 1, justifyContent: "space-evenly" },
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  title: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.md },
  value: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
