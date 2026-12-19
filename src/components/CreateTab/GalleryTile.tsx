import React, { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { Heart } from '../../icons';
import { PressableScale } from '../../motion';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { useTheme } from '../../ThemeContext';
import type { GalleryMediaItem } from '../../types';
import { GALLERY_TILE_RADIUS, formatDuration } from './galleryLayout';
import { mediaLabel } from './mediaLabel';
import { tileDecode } from './galleryThumbs';

interface GalleryTileProps {
  item: GalleryMediaItem;
  /** Image to draw (thumbnail, or the photo when there is none); null while it loads. */
  source: string | null;
  onPress: () => void;
  /** Long press starts picking several. */
  onLongPress?: () => void;
  /** Place in a multi-select (1, 2 …), or null when not picked. */
  pickedNumber?: number | null;
  /** Side of the tile (pinch changes it). */
  size: number;
  /** Corner radius from `gridTileRadius(columns)` (defaults to GridLayout.radius). */
  radius?: number;
  /** Native image crossfade duration (ms); 0 for reduced motion or instant display. */
  fadeMs?: number;
}

const FAV_SIZE = 22;

/** One rounded square in the gallery grid: steady placeholder underneath, native crossfade when decoded. */
export const GalleryTile: React.FC<GalleryTileProps> = memo(function GalleryTile({
  item,
  source,
  onPress,
  onLongPress,
  pickedNumber = null,
  size,
  radius = GALLERY_TILE_RADIUS,
  fadeMs = Motion.fadeMs,
}) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      onLongPress={onLongPress}
      pressedScale={Motion.pressScaleDeep}
      accessibilityRole="button"
      accessibilityLabel={mediaLabel(item)}
      accessibilityHint={pickedNumber != null ? 'Ausgewählt, tippen hebt die Auswahl auf' : 'Öffnet den Editor'}
      accessibilityState={{ selected: pickedNumber != null }}
      style={[
        styles.tile,
        { width: size, height: size, borderRadius: radius, backgroundColor: colors.thumb },
        pickedNumber != null ? [styles.picked, { borderColor: colors.accent }] : null,
      ]}
    >
      {source ? <TileImage item={item} source={source} fadeMs={fadeMs} /> : null}
      {source && item.isFavorite ? (
        <View style={[styles.fav, { backgroundColor: colors.mediaBadge }]}>
          <Heart size={11} color={colors.mediaBadgeText} weight="fill" />
        </View>
      ) : null}
      {pickedNumber != null && (
        <View style={[styles.pick, { backgroundColor: colors.accent }]}>
          <Text style={[styles.pickText, { color: colors.accentOn }]}>{pickedNumber}</Text>
        </View>
      )}
      {source && item.kind !== 'static' ? (
        <View style={styles.badgeAt}>
          <MediaBadge item={item} />
        </View>
      ) : null}
    </PressableScale>
  );
});

/**
 * The photo of a tile. A thumbnail is decoded once at its own size (shared by every grid size and
 * the zoom layer); a full photo only at tile size. Native `fadeDuration` crossfades fresh decodes
 * in Fresco without JS/Reanimated overhead and skips the fade automatically on memory-cache hits.
 */
export const TileImage: React.FC<{
  item: GalleryMediaItem;
  source: string;
  fade?: boolean;
  fadeMs?: number;
}> = ({ item, source, fade = true, fadeMs = Motion.fadeMs }) => (
  <Image
    source={{ uri: source }}
    style={styles.img}
    resizeMode="cover"
    resizeMethod={tileDecode(item, source)}
    fadeDuration={fade ? fadeMs : 0}
  />
);

/** "GIF" or the video length, in the lower left corner of a tile. */
export const MediaBadge: React.FC<{ item: GalleryMediaItem }> = ({ item }) => {
  const { colors } = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
      <Text style={[styles.badgeText, { color: colors.textPrimary }]} numberOfLines={1}>
        {item.kind === 'gif' ? 'GIF' : formatDuration(item.durationMs)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  tile: {
    borderRadius: GALLERY_TILE_RADIUS,
    overflow: 'hidden',
  },
  img: { width: '100%', height: '100%' },
  picked: { borderWidth: 3 },
  pick: {
    position: 'absolute',
    top: Space.sm,
    right: Space.sm,
    width: FAV_SIZE,
    height: FAV_SIZE,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickText: { fontFamily: Fonts.bold, fontSize: FontSize.xs },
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
  badgeAt: { position: 'absolute', left: Space.sm, bottom: Space.sm },
  badge: {
    paddingHorizontal: Space.sm,
    paddingVertical: Space.xxs,
    borderRadius: Radii.swatch,
    borderWidth: 1,
  },
  badgeText: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
});
