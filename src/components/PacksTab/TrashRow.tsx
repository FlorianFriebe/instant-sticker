/** "Mülleimer (3)" under the pack overview; only there while something is in the trash. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { CaretRight, Trash } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { PressableScale } from '../../motion';

interface TrashRowProps {
  count: number;
  onPress: () => void;
}

export const TrashRow: React.FC<TrashRowProps> = ({ count, onPress }) => {
  const { colors } = useTheme();
  if (count === 0) return null;
  return (
    <PressableScale
      onPress={onPress}
      onLongPress={() => undefined}
      accessibilityRole="button"
      style={[styles.row, { backgroundColor: colors.card }]}
    >
      <View style={[styles.icon, { backgroundColor: colors.segment }]}>
        <Trash size={18} color={colors.textPrimary} weight="bold" />
      </View>
      <View style={styles.text}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Mülleimer ({count})</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>Gelöschtes 30 Tage lang zurückholen</Text>
      </View>
      <CaretRight size={16} color={colors.textSecondary} weight="bold" />
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  row: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.md,
    borderRadius: Radii.card,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: Space.xxs,
  },
  title: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.lg,
  },
  sub: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
  },
});
