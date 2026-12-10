import React from 'react';
import { StyleSheet } from 'react-native';
import { Text } from '../ui/Text';
import { ArrowsMerge, FloppyDisk, ShareNetwork, Trash } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Radii, Space } from '../../theme';
import { PressableScale, barIn, barOut } from '../../motion';
import Animated from 'react-native-reanimated';

interface PackSelectionBarProps {
  count: number;
  busy: boolean;
  onShare: () => void;
  onBackup: () => void;
  onMerge: () => void;
  onDelete: () => void;
}

const ICON = 22;
const BAR_MIN_HEIGHT = 64;

/** Dark bar while several packs are selected: Teilen, Sichern, Zusammenführen, Löschen. */
export const PackSelectionBar: React.FC<PackSelectionBarProps> = ({
  count,
  busy,
  onShare,
  onBackup,
  onMerge,
  onDelete,
}) => {
  const { colors } = useTheme();
  const actions = [
    { key: 'share', label: 'Teilen', icon: <ShareNetwork size={ICON} color={Brand.white} />, onPress: onShare },
    { key: 'backup', label: 'Sichern', icon: <FloppyDisk size={ICON} color={Brand.white} />, onPress: onBackup },
  ];
  if (count > 1) {
    actions.push({
      key: 'merge',
      label: 'Zusammenführen',
      icon: <ArrowsMerge size={ICON} color={Brand.white} />,
      onPress: onMerge,
    });
  }
  return (
    <Animated.View entering={barIn} exiting={barOut} style={[styles.bar, { backgroundColor: colors.nav, opacity: busy ? 0.6 : 1 }]}>
      {actions.map((a) => (
        <PressableScale
          key={a.key}
          onPress={a.onPress}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={a.label}
          style={[styles.action]}
        >
          {a.icon}
          <Text style={[styles.label, { color: Brand.white }]} numberOfLines={1}>
            {a.label}
          </Text>
        </PressableScale>
      ))}
      <PressableScale
        onPress={onDelete}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel="Löschen"
        style={[styles.action]}
      >
        <Trash size={ICON} color={colors.danger} />
        <Text style={[styles.label, { color: colors.danger }]} numberOfLines={1}>
          Löschen
        </Text>
      </PressableScale>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Space.sm,
    borderRadius: Radii.sheet,
    minHeight: BAR_MIN_HEIGHT,
    elevation: 8,
  },
  action: { flex: 1, alignItems: 'center', gap: Space.xs, paddingVertical: Space.sm },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
});
