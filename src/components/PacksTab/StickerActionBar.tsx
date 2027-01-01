import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LabelText } from '../ui/Text';
import { ArrowsDownUp, Copy, ShareNetwork, SlidersHorizontal, SpeakerHigh, Trash } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Brand, Elevation, Fonts, FontSize, Radii, Space } from '../../theme';
import { PressableScale, barIn, barOut } from '../../motion';
import Animated from 'react-native-reanimated';
import { NAV_ITEM_HEIGHT, NAV_PILL_HEIGHT, NAV_PILL_PADDING } from '../navMetrics';

interface StickerActionBarProps {
  /** Number of stickers the actions apply to (at least 1; with none the bar is not shown). */
  count: number;
  onShare: () => void;
  onCopy: () => void;
  /** Only for one sticker: open it in the editor again. */
  onEdit?: () => void;
  onDelete: () => void;
  onSound?: () => void;
  /** "Sortieren": opens the "Auf ein Pack ziehen" tray in the bar's place. */
  onSort?: () => void;
  /** True when rendered inside the morphing BottomNav capsule. */
  embedded?: boolean;
  style?: StyleProp<ViewStyle>;
}

const ICON = 20;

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
  onSound,
  onSort,
  embedded = false,
  style,
}) => {
  const { colors } = useTheme();
  const single = count === 1;
  const actions: { key: string; label: string; icon: React.ReactNode; onPress: () => void; danger?: boolean }[] = [
    { key: 'share', label: 'Teilen', icon: <ShareNetwork size={ICON} color={Brand.white} weight="bold" />, onPress: onShare },
    { key: 'copy', label: 'Kopieren', icon: <Copy size={ICON} color={Brand.white} weight="bold" />, onPress: onCopy },
  ];
  if (onSort) {
    actions.push({ key: 'sort', label: 'Sortieren', icon: <ArrowsDownUp size={ICON} color={Brand.white} weight="bold" />, onPress: onSort });
  }
  if (single && onEdit) {
    actions.push({
      key: 'edit',
      label: 'Bearbeiten',
      icon: <SlidersHorizontal size={ICON} color={Brand.white} weight="bold" />,
      onPress: onEdit,
    });
  }
  if (single && onSound) {
    actions.push({ key: 'sound', label: 'Ton', icon: <SpeakerHigh size={ICON} color={Brand.white} weight="bold" />, onPress: onSound });
  }
  actions.push({
    key: 'delete',
    label: single ? 'Löschen' : `Löschen (${count})`,
    icon: <Trash size={ICON} color={colors.navDanger} weight="bold" />,
    onPress: onDelete,
    danger: true,
  });

  const inner = actions.map((a) => (
    <PressableScale
      key={a.key}
      onPress={a.onPress}
      accessibilityRole="button"
      accessibilityLabel={a.label}
      style={styles.action}
    >
      {a.icon}
      <LabelText style={[styles.label, { color: a.danger ? colors.navDanger : Brand.white }]}>
        {a.label}
      </LabelText>
    </PressableScale>
  ));

  if (embedded) {
    return <View style={styles.embedded}>{inner}</View>;
  }

  return (
    <Animated.View entering={barIn} exiting={barOut} style={[styles.bar, { backgroundColor: colors.nav, borderColor: colors.navBorder }, style]}>
      {inner}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  embedded: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: NAV_ITEM_HEIGHT,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: NAV_PILL_PADDING,
    borderRadius: Radii.pill,
    borderWidth: 1,
    height: NAV_PILL_HEIGHT,
    boxShadow: Elevation.navPill,
    elevation: 12,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    height: NAV_ITEM_HEIGHT,
    justifyContent: 'center',
    gap: Space.xxs,
  },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
});
