import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Heart } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { GalleryMediaItem } from '../../types';
import { TILE_SIZE, formatDuration } from './galleryLayout';
import { mediaLabel } from './mediaLabel';

interface GalleryTileProps {
  item: GalleryMediaItem;
  onPress: () => void;
}

const FAV_SIZE = 22;

/** One rounded square in the 3-column gallery grid. */
export const GalleryTile: React.FC<GalleryTileProps> = ({ item, onPress }) => {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={mediaLabel(item)}
      accessibilityHint="Öffnet den Editor"
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: colors.thumb, opacity: pressed ? 0.78 : 1 },
      ]}
    >
      <Image source={{ uri: item.uri }} style={styles.img} resizeMode="cover" />
      {item.isFavorite && (
        <View style={[styles.fav, { backgroundColor: colors.mediaBadge }]}>
          <Heart size={11} color={colors.mediaBadgeText} weight="fill" />
        </View>
      )}
      {item.kind !== 'static' && (
        <View
          style={[styles.badge, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}
        >
          <Text style={[styles.badgeText, { color: colors.textPrimary }]}>
            {item.kind === 'gif' ? 'GIF' : formatDuration(item.durationMs)}
          </Text>
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: Radii.lg,
    overflow: 'hidden',
  },
  img: { width: '100%', height: '100%' },
  fav: {
    position: 'absolute',
    top: Space.sm,
    left: Space.sm,
    width: FAV_SIZE,
    height: FAV_SIZE,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    left: Space.sm,
    bottom: Space.sm,
    paddingHorizontal: Space.sm,
    paddingVertical: Space.xxs,
    borderRadius: Radii.sm + 2,
    borderWidth: 1,
  },
  badgeText: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
});
