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

const TABS: { id: MainTab; label: string; Icon: typeof PlusSquare }[] = [
  { id: 'create', label: 'Erstellen', Icon: PlusSquare },
  { id: 'packs', label: 'Packs', Icon: Stack },
];

/** Floating dark pill with the two main tabs. */
export const BottomNav: React.FC<BottomNavProps> = ({ active, onSelect }) => {
  const { colors } = useTheme();
  return (
    <View style={[styles.bar, { backgroundColor: colors.bg }]}>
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
    alignItems: 'center',
    paddingTop: Space.sm,
    // Room for the Android gesture/navigation bar (edge-to-edge).
    paddingBottom: Platform.OS === 'android' ? Space.xl : Space.md,
  },
  pill: {
    flexDirection: 'row',
    gap: Space.xs + 2,
    padding: Space.xs + 2,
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
