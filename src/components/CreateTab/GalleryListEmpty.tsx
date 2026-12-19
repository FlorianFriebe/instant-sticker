import React from 'react';
import { StyleSheet } from 'react-native';
import { Text } from '../ui/Text';
import { Images } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import { SkeletonGrid } from '../ui/Skeleton';
import { CELL_PAD, TILE_GAP } from './galleryLayout';
import { EmptyState } from './EmptyState';

interface GalleryListEmptyProps {
  loading: boolean;
  /** False while persisted column preference is still being read: avoids flashing a wrong column count. */
  columnsReady?: boolean;
  /** Current grid, so the loading tiles match the real ones. */
  columns: number;
  /** Number of placeholder rows needed to cover the visible viewport. */
  rows: number;
  tileSize: number;
  /** Nothing caught and nothing in the gallery at all (not just for this filter). */
  nothingAtAll: boolean;
  onOpenSystemPicker: () => void;
}

/** What the gallery grid shows without tiles: grey loading tiles, the full empty state, or "nothing for this filter". */
export const GalleryListEmpty: React.FC<GalleryListEmptyProps> = ({
  loading,
  columnsReady = true,
  columns,
  rows,
  tileSize,
  nothingAtAll,
  onOpenSystemPicker,
}) => {
  const { colors } = useTheme();
  if (loading) {
    if (!columnsReady) return null;
    return (
      <SkeletonGrid
        columns={columns}
        rows={rows}
        tileSize={tileSize}
        gap={TILE_GAP}
        cellPadding={CELL_PAD}
      />
    );
  }
  if (nothingAtAll) {
    return (
      <EmptyState
        title="Noch keine Aufnahmen"
        text="Mach einen Screenshot oder eine Bildschirmaufnahme. Sticker-Magnet legt sie hier ab."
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
  noMatch: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.md,
    textAlign: 'center',
    paddingVertical: Space.xl * 2,
  },
});
