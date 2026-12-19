import { memo, useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import type { GalleryMediaItem } from '../../types';
import { CELL_PAD, TILE_GAP } from './galleryLayout';
import { tileSource, type ThumbStore } from './galleryThumbs';
import { useThumb } from './useGalleryThumbs';
import { GalleryTile } from './GalleryTile';

interface GalleryCellProps {
  item: GalleryMediaItem;
  /** Thumbnails from useGalleryThumbs: the cell listens to its own one only. */
  thumbs: ThumbStore;
  size: number;
  radius?: number;
  fadeMs?: number;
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
  thumbs,
  size,
  radius,
  fadeMs,
  pickedNumber,
  onTap,
}: GalleryCellProps) {
  const thumb = useThumb(thumbs, item.id);
  const handlePress = useCallback(() => onTap(item), [onTap, item]);
  return (
    <View style={[styles.cell, { height: size + TILE_GAP }]}>
      <GalleryTile
        item={item}
        source={tileSource(item, thumb)}
        size={size}
        radius={radius}
        fadeMs={fadeMs}
        pickedNumber={pickedNumber}
        onPress={handlePress}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  cell: { paddingHorizontal: CELL_PAD },
});
