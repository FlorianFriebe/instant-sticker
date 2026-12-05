import React, { useEffect, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useTheme } from '../../ThemeContext';
import { Radii, Space } from '../../theme';
import type { GalleryMediaItem } from '../../types';
import { MediaBadge, TileImage } from './GalleryTile';
import { tileSizeFor } from './galleryLayout';
import { tileSource } from './galleryThumbs';
import type { MorphStore, ZoomView } from './useGalleryZoom';
import { cellRect, mixRect } from './zoomMorph';

interface GalleryZoomLayerProps {
  store: MorphStore;
  items: readonly GalleryMediaItem[];
  thumbs: Readonly<Record<string, string>>;
  view: SharedValue<ZoomView>;
  progress: SharedValue<number>;
  active: SharedValue<boolean>;
  /** Set once the tiles are drawn, so the list only starts moving behind a covering layer. */
  shown: SharedValue<boolean>;
}

/** Scroll offset the zoom is at right now (between the two grids). */
function scrollNow(v: ZoomView, p: number): number {
  'worklet';
  return v.sA + (v.sB - v.sA) * p;
}

/**
 * The photos while two fingers zoom: an opaque layer over the grid (below the header) in which
 * every tile glides between its place in two grids. Draws nothing while no zoom is running.
 */
export const GalleryZoomLayer: React.FC<GalleryZoomLayerProps> = ({ store, items, thumbs, view, progress, active, shown }) => {
  const morph = useSyncExternalStore(store.subscribe, store.get);
  const { colors } = useTheme();
  const mounted = morph !== null;
  useEffect(() => {
    if (mounted) shown.set(true);
  }, [mounted, shown]);

  // The layer starts where the grid starts, so the header above stays visible and moves with the list.
  const windowStyle = useAnimatedStyle(() => {
    const v = view.get();
    const top = Math.max(0, v.gridTop - scrollNow(v, progress.get()));
    return { opacity: active.get() && shown.get() ? 1 : 0, transform: [{ translateY: top }] };
  });
  const contentStyle = useAnimatedStyle(() => {
    const v = view.get();
    return { transform: [{ translateY: -Math.max(0, v.gridTop - scrollNow(v, progress.get())) }] };
  });

  if (!morph) return null;
  const tiles = items.slice(morph.first, morph.last + 1);
  return (
    <View style={styles.clip} pointerEvents="none">
      <Animated.View style={[styles.window, { backgroundColor: colors.bg }, windowStyle]}>
        <Animated.View style={[StyleSheet.absoluteFill, contentStyle]}>
          {tiles.map((item, i) => (
            <ZoomTile
              key={item.id}
              index={morph.first + i}
              item={item}
              source={tileSource(item, thumbs[item.id])}
              baseSize={morph.baseSize}
              view={view}
              progress={progress}
            />
          ))}
        </Animated.View>
      </Animated.View>
    </View>
  );
};

interface ZoomTileProps {
  index: number;
  item: GalleryMediaItem;
  source: string | null;
  baseSize: number;
  view: SharedValue<ZoomView>;
  progress: SharedValue<number>;
}

/** One photo of the zoom layer: laid out once at the start grid's size, then only scaled and moved. */
const ZoomTile = React.memo<ZoomTileProps>(({ index, item, source, baseSize, view, progress }) => {
  const { colors } = useTheme();
  const tileStyle = useAnimatedStyle(() => {
    const v = view.get();
    const r = mixRect(cellRect(index, v.a, v.sA, v.gridTop), cellRect(index, v.b, v.sB, v.gridTop), progress.get());
    const k = r.size / baseSize;
    // The list's tiles keep the same corner radius at every size.
    return { borderRadius: Radii.lg / k, transform: [{ translateX: r.x }, { translateY: r.y }, { scale: k }] };
  });
  // The badge keeps its size, as in the list.
  const badgeStyle = useAnimatedStyle(() => {
    const v = view.get();
    const p = progress.get();
    const size = tileSizeFor(v.a) + (tileSizeFor(v.b) - tileSizeFor(v.a)) * p;
    return { transform: [{ scale: baseSize / size }] };
  });
  return (
    <Animated.View
      style={[styles.tile, { width: baseSize, height: baseSize, backgroundColor: colors.thumb }, tileStyle]}
    >
      {source ? <TileImage item={item} source={source} fade={false} /> : null}
      {item.kind !== 'static' ? (
        <Animated.View style={[styles.badgeAt, badgeStyle]}>
          <MediaBadge item={item} />
        </Animated.View>
      ) : null}
    </Animated.View>
  );
});
ZoomTile.displayName = 'ZoomTile';

const styles = StyleSheet.create({
  clip: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  window: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  tile: { position: 'absolute', left: 0, top: 0, overflow: 'hidden', transformOrigin: 'left top' },
  // Grows from the lower left corner, with the same inset as in the list.
  badgeAt: { position: 'absolute', left: 0, bottom: 0, padding: Space.sm, transformOrigin: 'left bottom' },
});
