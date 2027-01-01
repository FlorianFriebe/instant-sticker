import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { BookmarkSimple, SlidersHorizontal, Star } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import { BottomSheet, SheetModal } from '../../ui';
import { PressableScale } from '../../../motion';

interface MyStyleMenuProps {
  visible: boolean;
  hasSaved: boolean;
  onApply: () => void;
  onSave: () => void;
  onOpenOverview: () => void;
  onClose: () => void;
}

const ROW_ICON = 40;
const ICON = 20;

/** Star in the editor's top bar: apply, remember or adjust "Mein Stil". */
export const MyStyleMenu: React.FC<MyStyleMenuProps> = ({
  visible,
  hasSaved,
  onApply,
  onSave,
  onOpenOverview,
  onClose,
}) => {
  const { colors } = useTheme();
  const rows = [
    {
      key: 'apply',
      label: 'Meinen Stil anwenden',
      sub: hasSaved ? 'Auf diesen Sticker legen' : 'Noch kein Stil gemerkt',
      icon: <Star size={ICON} color={colors.textPrimary} weight="bold" />,
      onPress: onApply,
      disabled: !hasSaved,
    },
    {
      key: 'save',
      label: 'Diesen Stil merken',
      sub: 'Werte dieses Stickers übernehmen',
      icon: <BookmarkSimple size={ICON} color={colors.textPrimary} weight="bold" />,
      onPress: onSave,
      disabled: false,
    },
    {
      key: 'adjust',
      label: 'Stil anpassen …',
      sub: 'Festlegen, was zum Stil gehört',
      icon: <SlidersHorizontal size={ICON} color={colors.textPrimary} weight="bold" />,
      onPress: onOpenOverview,
      disabled: false,
    },
  ];
  return (
    <SheetModal visible={visible} onClose={onClose}>
      <BottomSheet onDismiss={onClose}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>Mein Stil</Text>
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          Rundung, Kontur, Schrift und mehr merken, damit die nächsten Sticker gleich aussehen.
        </Text>
        <View>
          {rows.map((r) => (
            <PressableScale
              key={r.key}
              onPress={r.onPress}
              disabled={r.disabled}
              accessibilityRole="button"
              accessibilityLabel={r.label}
              accessibilityState={{ disabled: r.disabled }}
              style={[
                styles.row,
                { backgroundColor: 'transparent', opacity: r.disabled ? 0.4 : 1 },
              ]}
            >
              <View style={[styles.rowIcon, { backgroundColor: colors.segment }]}>{r.icon}</View>
              <View style={styles.textCol}>
                <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>{r.label}</Text>
                <Text style={[styles.rowSub, { color: colors.textSecondary }]}>{r.sub}</Text>
              </View>
            </PressableScale>
          ))}
        </View>
      </BottomSheet>
    </SheetModal>
  );
};

const styles = StyleSheet.create({
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, marginTop: Space.xs, marginBottom: Space.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingVertical: Space.sm,
    paddingHorizontal: Space.sm,
    borderRadius: Radii.lg,
  },
  rowIcon: {
    width: ROW_ICON,
    height: ROW_ICON,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: { flex: 1, gap: Space.xxs },
  rowLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  rowSub: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
});
