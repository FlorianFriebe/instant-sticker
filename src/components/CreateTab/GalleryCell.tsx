import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { GalleryMediaItem } from '../../types';
import { CELL_PAD, TILE_GAP } from './galleryLayout';
import { tileSource } from './galleryThumbs';
import { GalleryTile } from './GalleryTile';

interface GalleryCellProps {
  item: GalleryMediaItem;
  /** Thumbnail uri from useGalleryThumbs (undefined while loading). */
  thumb: string | undefined;
  size: number;
  columns: number;
  pickedNumber: number | null;
  /** Stable across renders, so a new thumbnail elsewhere does not redraw this cell. */
  onTap: (item: GalleryMediaItem) => void;
}

/**
 * One cell of the gallery list: fixed row height (tile + gap below), so the list cannot drop the
 * gap between rows. Memoised: only the cells whose thumbnail or selection changed draw again.
 */
export const GalleryCell = memo(function GalleryCell({
  item,
  thumb,
  size,
  columns,
  pickedNumber,
  onTap,
}: GalleryCellProps) {
  return (
    <View style={[styles.cell, { height: size + TILE_GAP }]}>
      <GalleryTile
        item={item}
        source={tileSource(item, thumb)}
        size={size}
        columns={columns}
        pickedNumber={pickedNumber}
        onPress={() => onTap(item)}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  cell: { paddingHorizontal: CELL_PAD },
});
