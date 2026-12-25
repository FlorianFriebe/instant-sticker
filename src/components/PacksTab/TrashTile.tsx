/** "Mülleimer" as a tile in the pack grid (#424): fills the free place beside the last pack. */
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { Trash } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { PressableScale } from '../../motion';
import type { TrashItem } from '../../types';
import { trashSummary } from './trashLabels';

interface TrashTileProps {
  items: TrashItem[];
  onPress: () => void;
}

const SIDE = [0, 1, 2];
/** Height of the ⋮ button that sets the name row of a PackCard. */
const NAME_H = 32;

/** Same build as a tall PackCard: 3 × 3 pictures (in grey), name, one line below. */
export const TrashTile: React.FC<TrashTileProps> = ({ items, onPress }) => {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      onLongPress={() => undefined}
      accessibilityRole="button"
      accessibilityLabel={`Mülleimer, ${trashSummary(items)}`}
      style={[styles.card, { backgroundColor: colors.card }]}
    >
      <View style={[styles.grid, { backgroundColor: colors.segment }]}>
        {SIDE.map((row) => (
          <View key={row} style={styles.gridRow}>
            {SIDE.map((col) => {
              const uri = items[row * SIDE.length + col]?.previewUri;
              return (
                <View key={col} style={styles.cell}>
                  {uri ? <Image source={{ uri }} style={styles.picture} resizeMode="contain" /> : null}
                </View>
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.name}>
        <Trash size={18} color={colors.textPrimary} weight="bold" />
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
          Mülleimer
        </Text>
      </View>
      <Text style={[styles.sub, { color: colors.textSecondary }]} numberOfLines={1}>
        {trashSummary(items)}
      </Text>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  // As tall as the pack beside it.
  card: { flexGrow: 1, padding: Space.sm, gap: Space.sm, borderRadius: Radii.card, borderWidth: 2, borderColor: 'transparent' },
  grid: { width: '100%', aspectRatio: 1, gap: Space.xs, padding: Space.xs, borderRadius: Radii.lg },
  gridRow: { flex: 1, flexDirection: 'row', gap: Space.xxs },
  cell: { flex: 1, borderRadius: Radii.sm, overflow: 'hidden' },
  picture: { width: '100%', height: '100%', opacity: 0.55, filter: [{ grayscale: 1 }] },
  name: { minHeight: NAME_H, flexDirection: 'row', alignItems: 'center', gap: Space.xs + 2, paddingHorizontal: Space.xs },
  title: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.xl },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.sm, paddingHorizontal: Space.xs },
});
