import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LabelText } from '../ui/Text';
import { ArrowsMerge, FloppyDisk, ShareNetwork, Trash } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Brand, Elevation, Fonts, FontSize, Radii, Space } from '../../theme';
import { PressableScale, barIn, barOut } from '../../motion';
import Animated from 'react-native-reanimated';
import { NAV_ITEM_HEIGHT, NAV_PILL_HEIGHT, NAV_PILL_PADDING } from '../navMetrics';

interface PackSelectionBarProps {
  count: number;
  busy: boolean;
  onShare: () => void;
  onBackup: () => void;
  onMerge: () => void;
  onDelete: () => void;
  /** True when rendered inside the morphing BottomNav capsule. */
  embedded?: boolean;
}

const ICON = 20;

/** Dark bar while several packs are selected: Teilen, Sichern, Zusammenführen, Löschen. */
export const PackSelectionBar: React.FC<PackSelectionBarProps> = ({
  count,
  busy,
  onShare,
  onBackup,
  onMerge,
  onDelete,
  embedded = false,
}) => {
  const { colors } = useTheme();
  const actions = [
    { key: 'share', label: 'Teilen', icon: <ShareNetwork size={ICON} color={Brand.white} weight="bold" />, onPress: onShare },
    { key: 'backup', label: 'Sichern', icon: <FloppyDisk size={ICON} color={Brand.white} weight="bold" />, onPress: onBackup },
  ];
  if (count > 1) {
    actions.push({
      key: 'merge',
      label: 'Zusammenführen',
      icon: <ArrowsMerge size={ICON} color={Brand.white} weight="bold" />,
      onPress: onMerge,
    });
  }
  const inner = (
    <>
      {actions.map((a) => (
        <PressableScale
          key={a.key}
          onPress={a.onPress}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={a.label}
          style={styles.action}
        >
          {a.icon}
          <LabelText style={[styles.label, { color: Brand.white }]}>
            {a.label}
          </LabelText>
        </PressableScale>
      ))}
      <PressableScale
        onPress={onDelete}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel="Löschen"
        style={styles.action}
      >
        <Trash size={ICON} color={colors.navDanger} weight="bold" />
        <LabelText style={[styles.label, { color: colors.navDanger }]}>
          Löschen
        </LabelText>
      </PressableScale>
    </>
  );
  if (embedded) {
    return <View style={[styles.embedded, { opacity: busy ? 0.6 : 1 }]}>{inner}</View>;
  }
  return (
    <Animated.View
      entering={barIn}
      exiting={barOut}
      style={[styles.bar, { backgroundColor: colors.nav, borderColor: colors.navBorder, opacity: busy ? 0.6 : 1 }]}
    >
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
    justifyContent: 'center',
    height: NAV_ITEM_HEIGHT,
    gap: Space.xxs,
  },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
});
