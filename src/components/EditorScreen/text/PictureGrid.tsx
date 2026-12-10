/** "Text → Sticker → Galerie / Sticker": grid of picture tiles; a tap puts the picture on the sticker. */
import { useState } from 'react';
import { ActivityIndicator, FlatList, Image, StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space } from '../../../theme';
import { cellsPerRow, toRows } from './gridRows';
import type { PictureEntry } from './pictureSources';

interface PictureGridProps {
  /** null while loading. */
  pictures: PictureEntry[] | null;
  canAdd: boolean;
  onPick: (uri: string) => void;
  /** Shown when there is nothing to pick. */
  emptyText: string;
}

const TILE = 54;

/** Square tiles (picture shown whole); the grid fills the rest of the fixed tab height and scrolls inside it. */
export function PictureGrid({ pictures, canAdd, onPick, emptyText }: PictureGridProps) {
  const { colors } = useTheme();
  if (pictures === null) {
    return (
      <View style={[styles.grid, styles.center]}>
        <ActivityIndicator size="small" color={colors.textSecondary} />
      </View>
    );
  }
  if (pictures.length === 0) {
    return (
      <View style={[styles.grid, styles.center]}>
        <Text style={[styles.empty, { color: colors.textSecondary }]}>{emptyText}</Text>
      </View>
    );
  }
  return (
    <Grid pictures={pictures} canAdd={canAdd} onPick={onPick} />
  );
}

function Grid({ pictures, canAdd, onPick }: Omit<PictureGridProps, 'emptyText' | 'pictures'> & { pictures: PictureEntry[] }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const perRow = cellsPerRow(width, TILE, Control.gap);
  return (
    // Decided exception (2026-12-09): the picture list scrolls inside the fixed tab height.
    // eslint-disable-next-line sheets/sheet-no-scroll
    <FlatList
      data={toRows(pictures, perRow)}
      keyExtractor={(row) => row[0]?.key ?? ''}
      showsVerticalScrollIndicator
      style={styles.grid}
      contentContainerStyle={styles.rows}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      renderItem={({ item: row }) => (
        <View style={styles.row}>
          {row.map((p) => (
            <PressableScale
              key={p.key}
              onPress={() => onPick(p.uri)}
              disabled={!canAdd}
              accessibilityRole="button"
              accessibilityLabel="Bild einfügen"
              style={[styles.tile, { backgroundColor: colors.control, opacity: canAdd ? 1 : 0.4 }]}
            >
              <Image source={{ uri: p.thumb }} style={styles.image} resizeMode="contain" />
            </PressableScale>
          ))}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  // At least two rows (tablet side panel has no fixed height).
  grid: { flex: 1, minHeight: TILE * 2 + Control.gap },
  center: { alignItems: 'center', justifyContent: 'center' },
  rows: { gap: Control.gap },
  row: { flexDirection: 'row', gap: Control.gap },
  tile: { width: TILE, height: TILE, borderRadius: Radii.control, overflow: 'hidden', padding: Space.xxs },
  image: { flex: 1 },
  empty: { fontFamily: Fonts.regular, fontSize: FontSize.sm, textAlign: 'center' },
});
