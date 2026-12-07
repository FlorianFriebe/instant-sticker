import React from 'react';
import { StyleSheet } from 'react-native';
import { Text } from '../ui/Text';
import { Images } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import { StickerFangIcon } from '../ui';
import { SkeletonGrid } from '../ui/Skeleton';
import { CELL_PAD, TILE_GAP } from './galleryLayout';
import { EmptyState } from './EmptyState';

const ICON_LG = 32;
/** Rows of grey tiles while the gallery loads: enough to fill the first screen. */
const SKELETON_ROWS = 5;

interface GalleryListEmptyProps {
  loading: boolean;
  /** Current grid, so the loading tiles match the real ones. */
  columns: number;
  tileSize: number;
  /** Nothing caught and nothing in the gallery at all (not just for this filter). */
  nothingAtAll: boolean;
  onOpenSystemPicker: () => void;
}

/** What the gallery grid shows without tiles: grey loading tiles, the full empty state, or "nothing for this filter". */
export const GalleryListEmpty: React.FC<GalleryListEmptyProps> = ({
  loading,
  columns,
  tileSize,
  nothingAtAll,
  onOpenSystemPicker,
}) => {
  const { colors } = useTheme();
  if (loading) {
    return (
      <SkeletonGrid columns={columns} rows={SKELETON_ROWS} tileSize={tileSize} gap={TILE_GAP} style={styles.skeleton} />
    );
  }
  if (nothingAtAll) {
    return (
      <EmptyState
        icon={<StickerFangIcon size={ICON_LG} color={colors.accent} strokeWidth={1.6} />}
        title="Noch keine Aufnahmen"
        text="Mach einen Screenshot oder eine Bildschirmaufnahme. Sticker-Fang legt sie hier ab."
        actionLabel="Aus Galerie wählen"
        actionIcon={<Images size={18} color={colors.accentOn} weight="regular" />}
        onAction={onOpenSystemPicker}
      />
    );
  }
  return (
    <Text style={[styles.noMatch, { color: colors.textSecondary }]}>
      Nichts für diesen Filter oder Zeitraum gefunden.
    </Text>
  );
};

const styles = StyleSheet.create({
  skeleton: { padding: CELL_PAD },
  noMatch: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.md,
    textAlign: 'center',
    paddingVertical: Space.xl * 2,
  },
});
