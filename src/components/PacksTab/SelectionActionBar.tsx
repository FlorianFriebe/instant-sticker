import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ShareNetwork, Star, Trash } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Brand, DarkColors, Fonts, FontSize, Radii, Space } from '../../theme';
import { BOTTOM_NAV_SPACE } from '../BottomNav';

interface SelectionActionBarProps {
  /** Number of selected stickers. */
  count: number;
  /** Shown only for a single selected sticker. */
  onSetTrayIcon?: () => void;
  /** Shown only for a single selected sticker. */
  onShare?: () => void;
  onDelete: () => void;
}

/** Floating dark bar at the bottom with the actions for the selected stickers. */
export const SelectionActionBar: React.FC<SelectionActionBarProps> = ({ count, onSetTrayIcon, onShare, onDelete }) => {
  const { colors } = useTheme();
  // The bar is always dark, so it uses the dark glass values in both themes.
  return (
    <View style={[styles.bar, { backgroundColor: colors.nav }]}>
      {onShare && (
        <Pressable
          onPress={onShare}
          accessibilityRole="button"
          accessibilityLabel="Sticker teilen"
          style={({ pressed }) => [styles.iconBtn, styles.glassBtn, { opacity: pressed ? 0.7 : 1 }]}
        >
          <ShareNetwork size={18} color={Brand.white} weight="bold" />
        </Pressable>
      )}
      {onSetTrayIcon && (
        <Pressable
          onPress={onSetTrayIcon}
          accessibilityRole="button"
          style={({ pressed }) => [styles.btn, styles.glassBtn, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Star size={16} color={Brand.white} weight="bold" />
          <Text style={[styles.text, { color: Brand.white }]}>Als Pack-Icon</Text>
        </Pressable>
      )}
      <Pressable
        onPress={onDelete}
        disabled={count === 0}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.btn,
          { backgroundColor: colors.danger, opacity: count === 0 ? 0.45 : pressed ? 0.8 : 1 },
        ]}
      >
        <Trash size={16} color={Brand.white} weight="bold" />
        <Text style={[styles.text, { color: Brand.white }]}>
          {count === 0 ? 'Sticker antippen' : onSetTrayIcon ? 'Löschen' : `Löschen (${count})`}
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: Space.lg,
    right: Space.lg,
    bottom: BOTTOM_NAV_SPACE + Space.sm,
    padding: Space.sm,
    borderRadius: Radii.sheet,
    flexDirection: 'row',
    gap: Space.sm,
    elevation: 8,
  },
  btn: {
    flex: 1,
    height: 48,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassBtn: {
    borderWidth: 1,
    backgroundColor: DarkColors.glass,
    borderColor: DarkColors.glassBorder,
  },
  text: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
  },
});
