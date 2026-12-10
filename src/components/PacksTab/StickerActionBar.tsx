import React from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from '../ui/Text';
import { ArrowsDownUp, Copy, ShareNetwork, SlidersHorizontal, Trash } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Radii, Space } from '../../theme';
import { PressableScale, barIn, barOut } from '../../motion';
import Animated from 'react-native-reanimated';

interface StickerActionBarProps {
  /** Number of stickers the actions apply to; 0 shows a hint instead. */
  count: number;
  onShare: () => void;
  onCopy: () => void;
  /** Only for one sticker: open it in the editor again. */
  onEdit?: () => void;
  onDelete: () => void;
  /** "Sortieren": pick where the selected stickers go. */
  onSort?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Dark bar with the sticker actions (action mode and full-screen view):
 * Teilen, Kopieren, Bearbeiten (Editor), Löschen. Several stickers show only
 * the first two and Löschen.
 */
export const StickerActionBar: React.FC<StickerActionBarProps> = ({
  count,
  onShare,
  onCopy,
  onEdit,
  onDelete,
  onSort,
  style,
}) => {
  const { colors } = useTheme();
  if (count === 0) {
    return (
      <Animated.View entering={barIn} exiting={barOut} style={[styles.bar, { backgroundColor: colors.nav }, style]}>
        <Text style={[styles.hint, { color: colors.navText }]}>Sticker antippen, um sie auszuwählen</Text>
      </Animated.View>
    );
  }
  const single = count === 1;
  const actions: { key: string; label: string; icon: React.ReactNode; onPress: () => void; danger?: boolean }[] = [
    { key: 'share', label: 'Teilen', icon: <ShareNetwork size={22} color={Brand.white} />, onPress: onShare },
    { key: 'copy', label: 'Kopieren', icon: <Copy size={22} color={Brand.white} />, onPress: onCopy },
  ];
  if (onSort) {
    actions.push({ key: 'sort', label: 'Sortieren', icon: <ArrowsDownUp size={22} color={Brand.white} />, onPress: onSort });
  }
  if (single && onEdit) {
    actions.push({
      key: 'edit',
      label: 'Bearbeiten',
      icon: <SlidersHorizontal size={22} color={Brand.white} />,
      onPress: onEdit,
    });
  }
  actions.push({
    key: 'delete',
    label: single ? 'Löschen' : `Löschen (${count})`,
    icon: <Trash size={22} color={colors.danger} />,
    onPress: onDelete,
    danger: true,
  });

  return (
    <Animated.View entering={barIn} exiting={barOut} style={[styles.bar, { backgroundColor: colors.nav }, style]}>
      {actions.map((a) => (
        <PressableScale
          key={a.key}
          onPress={a.onPress}
          accessibilityRole="button"
          accessibilityLabel={a.label}
          style={[styles.action]}
        >
          {a.icon}
          <Text style={[styles.label, { color: a.danger ? colors.danger : Brand.white }]} numberOfLines={1}>
            {a.label}
          </Text>
        </PressableScale>
      ))}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Space.sm,
    borderRadius: Radii.sheet,
    minHeight: 64,
    elevation: 8,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    gap: Space.xs,
    paddingVertical: Space.sm,
  },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  hint: { flex: 1, textAlign: 'center', fontFamily: Fonts.semibold, fontSize: FontSize.md },
});
