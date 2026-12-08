import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { Heart } from '../../icons';
import Animated from 'react-native-reanimated';
import { diagonalIn, PressableScale } from '../../motion';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { useTheme } from '../../ThemeContext';
import type { GalleryMediaItem } from '../../types';
import { formatDuration } from './galleryLayout';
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
  /** Position while the gallery builds up for the first time (C3); -1 = no intro. */
  introIndex?: number;
  /** Side of the tile and columns of the grid (pinch changes both). */
  size: number;
  columns: number;
}

const FAV_SIZE = 22;

/** One rounded square in the gallery grid. */
export const GalleryTile: React.FC<GalleryTileProps> = ({
  item,
  source,
  onPress,
  onLongPress,
  pickedNumber = null,
  introIndex = -1,
  size,
  columns,
}) => {
  const { colors } = useTheme();
  return (
    <Animated.View entering={diagonalIn(introIndex, columns)}>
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
          { width: size, height: size, backgroundColor: colors.thumb },
          pickedNumber != null ? [styles.picked, { borderColor: colors.accent }] : null,
        ]}
      >
        {source ? <TileImage item={item} source={source} /> : null}
        {item.isFavorite && (
          <View style={[styles.fav, { backgroundColor: colors.mediaBadge }]}>
            <Heart size={11} color={colors.mediaBadgeText} weight="fill" />
          </View>
        )}
        {pickedNumber != null && (
          <View style={[styles.pick, { backgroundColor: colors.accent }]}>
            <Text style={[styles.pickText, { color: colors.accentOn }]}>{pickedNumber}</Text>
          </View>
        )}
        {item.kind !== 'static' && (
          <View style={styles.badgeAt}>
            <MediaBadge item={item} />
          </View>
        )}
      </PressableScale>
    </Animated.View>
  );
};

/**
 * The photo of a tile. A thumbnail is decoded once at its own size (shared by every grid size and
 * the zoom layer); a full photo only at tile size. `fade` = fade in once loaded (off on the zoom layer).
 */
export const TileImage: React.FC<{ item: GalleryMediaItem; source: string; fade?: boolean }> = ({
  item,
  source,
  fade = true,
}) => (
  <Image
    source={{ uri: source }}
    style={styles.img}
    resizeMode="cover"
    resizeMethod={tileDecode(item, source)}
    fadeDuration={fade ? undefined : 0}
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
    borderRadius: Radii.lg,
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
    borderRadius: Radii.sm + 2,
    borderWidth: 1,
  },
  badgeText: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
});
