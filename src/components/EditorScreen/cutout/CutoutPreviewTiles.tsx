/** Empty "Freistellen" tab: four small previews (Original, Motiv, Mit Kontur, Auf Weiß); a tap applies one. */
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Colors, Fonts, FontSize, Radii, Space } from '../../../theme';
import type { CutoutPreset } from './useCutout';

interface CutoutPreviewTilesProps {
  sourceUri: string;
  /** Cut-out subject; null while it is being found (tiles show a spinner). */
  previewUri: string | null;
  onPick: (preset: CutoutPreset) => void;
}

/** Offsets of the white copies behind the subject that draw the "Mit Kontur" outline. */
const OUTLINE_PX = 2;
const D = OUTLINE_PX * Math.SQRT1_2;
const OUTLINE_OFFSETS: [number, number][] = [
  [-OUTLINE_PX, 0],
  [OUTLINE_PX, 0],
  [0, -OUTLINE_PX],
  [0, OUTLINE_PX],
  [-D, -D],
  [D, -D],
  [-D, D],
  [D, D],
];

type TileKey = 'original' | CutoutPreset;

const TILES: { key: TileKey; label: string }[] = [
  { key: 'original', label: 'Original' },
  { key: 'subject', label: 'Motiv' },
  { key: 'outline', label: 'Mit Kontur' },
  { key: 'white', label: 'Auf Weiß' },
];

/**
 * Four equal tiles in one row. "Original" is what the sticker is now (selected);
 * the others turn on "Auto" with that look, to be fine-tuned afterwards as usual.
 */
export function CutoutPreviewTiles({ sourceUri, previewUri, onPick }: CutoutPreviewTilesProps) {
  const { colors } = useTheme();

  const picture = (key: TileKey) => {
    if (key === 'original') return <Image source={{ uri: sourceUri }} style={styles.image} resizeMode="contain" />;
    if (!previewUri) return <ActivityIndicator size="small" color={colors.textSecondary} />;
    return (
      <>
        {key === 'outline'
          ? OUTLINE_OFFSETS.map(([x, y]) => (
              <Image
                key={`${x}_${y}`}
                source={{ uri: previewUri }}
                style={[styles.image, { tintColor: Colors.white, transform: [{ translateX: x }, { translateY: y }] }]}
                resizeMode="contain"
              />
            ))
          : null}
        <Image source={{ uri: previewUri }} style={styles.image} resizeMode="contain" />
      </>
    );
  };

  return (
    <View style={styles.row}>
      {TILES.map(({ key, label }) => {
        const selected = key === 'original';
        return (
          <PressableScale
            key={key}
            style={styles.cell}
            disabled={key !== 'original' && !previewUri}
            onPress={() => {
              if (key !== 'original') onPick(key);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={label}
          >
            <View
              style={[
                styles.tile,
                { backgroundColor: key === 'white' ? Colors.white : colors.thumb },
                selected ? { borderColor: colors.selection } : { borderColor: colors.control },
              ]}
            >
              {picture(key)}
            </View>
            <Text style={[styles.label, { color: selected ? colors.textPrimary : colors.textSecondary }]}>{label}</Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Space.sm },
  cell: { flex: 1, alignItems: 'center', gap: Space.xs },
  tile: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: Radii.control,
    borderWidth: 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { position: 'absolute', top: Space.xs, left: Space.xs, right: Space.xs, bottom: Space.xs },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
