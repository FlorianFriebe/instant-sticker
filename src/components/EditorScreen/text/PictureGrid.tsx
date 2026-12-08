/** "Text → Sticker → Galerie / Meine Sticker": sideways grid of picture tiles; a tap puts the picture on the sticker. */
import { ActivityIndicator, FlatList, Image, StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space } from '../../../theme';
import type { PictureEntry } from './pictureSources';

interface PictureGridProps {
  /** null while loading. */
  pictures: PictureEntry[] | null;
  canAdd: boolean;
  onPick: (uri: string) => void;
  /** Shown when there is nothing to pick. */
  emptyText: string;
}

/** Rows of the grid; with the gaps as tall as the emoji grid, so the sheet keeps its height. */
const ROWS = 3;
const TILE = 54;

function columns(list: PictureEntry[]): PictureEntry[][] {
  const out: PictureEntry[][] = [];
  for (let i = 0; i < list.length; i += ROWS) out.push(list.slice(i, i + ROWS));
  return out;
}

/** Square tiles (picture shown whole), scrolling sideways; sheets never scroll up and down. */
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
    <FlatList
      horizontal
      data={columns(pictures)}
      keyExtractor={(col) => col[0]?.key ?? ''}
      showsHorizontalScrollIndicator={false}
      style={styles.grid}
      contentContainerStyle={styles.cols}
      renderItem={({ item: col }) => (
        <View style={styles.col}>
          {col.map((p) => (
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
  grid: { height: TILE * ROWS + Control.gap * (ROWS - 1) },
  center: { alignItems: 'center', justifyContent: 'center' },
  cols: { gap: Control.gap },
  col: { gap: Control.gap },
  tile: { width: TILE, height: TILE, borderRadius: Radii.control, overflow: 'hidden', padding: Space.xxs },
  image: { flex: 1 },
  empty: { fontFamily: Fonts.regular, fontSize: FontSize.sm, textAlign: 'center' },
});
