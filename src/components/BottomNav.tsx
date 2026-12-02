import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { PlusSquare, Stack } from 'phosphor-react-native';
import { useTheme } from '../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../theme';

export type MainTab = 'create' | 'packs';

interface BottomNavProps {
  active: MainTab;
  onSelect: (tab: MainTab) => void;
}

const ITEM_HEIGHT = 48;
const ICON_SIZE = 20;
const PILL_PADDING = Space.xs + 2;
const BAR_PADDING_TOP = Space.sm;
// Room for the Android gesture/navigation bar (edge-to-edge).
const BAR_PADDING_BOTTOM = Platform.OS === 'android' ? Space.xl : Space.md;

/**
 * Height the floating nav covers at the bottom of the tab screens.
 * Scroll content and bottom bars of those screens keep at least this much space.
 */
export const BOTTOM_NAV_SPACE = BAR_PADDING_TOP + ITEM_HEIGHT + PILL_PADDING * 2 + BAR_PADDING_BOTTOM;

const TABS: { id: MainTab; label: string; Icon: typeof PlusSquare }[] = [
  { id: 'create', label: 'Erstellen', Icon: PlusSquare },
  { id: 'packs', label: 'Packs', Icon: Stack },
];

/** Dark pill with the two main tabs, floating over the content (no background strip). */
export const BottomNav: React.FC<BottomNavProps> = ({ active, onSelect }) => {
  const { colors } = useTheme();
  return (
    <View style={styles.bar} pointerEvents="box-none">
      <View style={[styles.pill, { backgroundColor: colors.nav }]}>
        {TABS.map(({ id, label, Icon }) => {
          const on = active === id;
          const fg = on ? colors.accentOn : colors.navText;
          return (
            <Pressable
              key={id}
              onPress={() => onSelect(id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[styles.item, on && { backgroundColor: colors.accent }]}
            >
              <Icon size={ICON_SIZE} color={fg} weight={on ? 'bold' : 'regular'} />
              <Text style={[styles.label, { color: fg, fontFamily: on ? Fonts.semibold : Fonts.medium }]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingTop: BAR_PADDING_TOP,
    paddingBottom: BAR_PADDING_BOTTOM,
  },
  pill: {
    flexDirection: 'row',
    gap: PILL_PADDING,
    padding: PILL_PADDING,
    borderRadius: Radii.pill,
    elevation: 8,
  },
  item: {
    height: ITEM_HEIGHT,
    paddingHorizontal: Space.lg + Space.xs,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  label: { fontSize: FontSize.lg },
});
