import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Heart } from 'phosphor-react-native';
import { Colors, FontSize, FontWeight } from '../../theme';
import type { GalleryMediaItem } from '../../types';
import { TILE_SIZE, formatDuration } from './galleryLayout';

interface GalleryTileProps {
  item: GalleryMediaItem;
  onPress: () => void;
}

/** One square in the 3-column gallery grid. */
export const GalleryTile: React.FC<GalleryTileProps> = ({ item, onPress }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [styles.tile, pressed && { opacity: 0.78 }]}
  >
    <Image source={{ uri: item.uri }} style={styles.tileImg} resizeMode="cover" />
    {item.isFavorite && (
      <View style={styles.favBadge}>
        <Heart size={10} color={Colors.white} weight="fill" />
      </View>
    )}
    {item.kind !== 'static' && (
      <View style={styles.durBadge}>
        <Text style={styles.durText}>
          {item.kind === 'gif' ? 'GIF' : formatDuration(item.durationMs)}
        </Text>
      </View>
    )}
  </Pressable>
);

const styles = StyleSheet.create({
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    backgroundColor: Colors.surface,
    borderRadius: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  tileImg: {
    width: '100%',
    height: '100%',
  },
  favBadge: {
    position: 'absolute',
    top: 5,
    left: 5,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durBadge: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    backgroundColor: Colors.overlayStrong,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  durText: {
    color: Colors.white,
    fontSize: FontSize.tiny,
    fontWeight: FontWeight.bold,
  },
});
