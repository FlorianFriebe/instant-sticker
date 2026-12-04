import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Heart } from 'phosphor-react-native';
import { PressableScale } from '../../motion';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { useTheme } from '../../ThemeContext';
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
    <PressableScale
      onPress={onPress}
      pressedScale={Motion.pressScaleDeep}
      accessibilityRole="button"
      accessibilityLabel={mediaLabel(item)}
      accessibilityHint="Öffnet den Editor"
      style={[styles.tile, { backgroundColor: colors.thumb }]}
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
    </PressableScale>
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
