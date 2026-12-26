import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { Plus } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { Button } from '../ui';

interface EmptyPacksProps {
  onCreate: () => void;
}

/** Shown when there are no packs yet. */
export const EmptyPacks: React.FC<EmptyPacksProps> = ({ onCreate }) => {
  const { colors } = useTheme();
  return (
    <View style={styles.root}>
      <View style={[styles.art, { backgroundColor: colors.card }]}>
        <View style={[styles.artCell, { backgroundColor: colors.accent }]} />
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.artCell, styles.artCellEmpty, { borderColor: colors.handle }]} />
        ))}
      </View>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>Noch keine Packs</Text>
      <Text style={[styles.desc, { color: colors.textSecondary }]}>
        Dein erster gespeicherter Sticker legt automatisch ein Pack an. Ein Pack fasst bis zu 30 Sticker.
      </Text>
      <Button
        label="Erstes Pack anlegen"
        onPress={onCreate}
        icon={<Plus size={18} color={colors.accentOn} weight="bold" />}
        wide
        style={styles.btn}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    gap: Space.md + 2,
    paddingHorizontal: Space.xl,
    paddingTop: Space.xl * 3,
  },
  art: {
    width: 120,
    height: 120,
    borderRadius: Radii.card + Space.sm,
    padding: Space.lg,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.sm,
  },
  artCell: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
  },
  artCellEmpty: {
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.display,
  },
  desc: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.md,
    lineHeight: FontSize.md * 1.45,
    textAlign: 'center',
  },
  btn: {
    marginTop: Space.xs + 2,
  },
});
