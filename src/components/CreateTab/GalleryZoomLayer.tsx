import React, { useEffect, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useTheme } from '../../ThemeContext';
import { GridLayout } from '../../theme';
import type { GalleryMediaItem } from '../../types';
import { GALLERY_TILE_RADIUS } from './galleryLayout';
import { TileImage } from './GalleryTile';
import { tileSource, type ThumbStore } from './galleryThumbs';
import type { MorphStore, ZoomView } from './useGalleryZoom';
import { cellRect, mixRect } from './zoomMorph';

interface ZoomLayerProps<T> {
  store: MorphStore;
  items: readonly T[];
  itemKey: (item: T) => string;
  renderTile: (item: T, size: number) => React.ReactNode;
  view: SharedValue<ZoomView>;
  progress: SharedValue<number>;
  active: SharedValue<boolean>;
  /** Set once the tiles are drawn, so the list only starts moving behind a covering layer. */
  shown: SharedValue<boolean>;
  /** Visual corner radius of each tile (defaults to GridLayout.radius). */
  tileRadius?: number;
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
export function GridZoomLayer<T>({
  store,
  items,
  itemKey,
  renderTile,
  view,
  progress,
  active,
  shown,
  tileRadius = GridLayout.radius,
}: ZoomLayerProps<T>) {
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
              key={itemKey(item)}
              index={morph.first + i}
              content={renderTile(item, morph.baseSize)}
              baseSize={morph.baseSize}
              tileRadius={tileRadius}
              view={view}
              progress={progress}
            />
          ))}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

interface GalleryZoomLayerProps extends Omit<ZoomLayerProps<GalleryMediaItem>, "itemKey" | "renderTile"> {
  thumbs: ThumbStore;
}

export function GalleryZoomLayer({ thumbs, ...props }: GalleryZoomLayerProps) {
  return (
    <GridZoomLayer
      {...props}
      tileRadius={GALLERY_TILE_RADIUS}
      itemKey={(item) => item.id}
      renderTile={(item) => {
        const source = tileSource(item, thumbs.get(item.id));
        return source ? <TileImage item={item} source={source} fade={false} /> : null;
      }}
    />
  );
}

interface ZoomTileProps {
  index: number;
  content: React.ReactNode;
  baseSize: number;
  tileRadius: number;
  view: SharedValue<ZoomView>;
  progress: SharedValue<number>;
}

/** One photo of the zoom layer: laid out once at the start grid's size, then only scaled and moved. */
const ZoomTile = React.memo<ZoomTileProps>(({ index, content, baseSize, tileRadius, view, progress }) => {
  const { colors } = useTheme();
  const tileStyle = useAnimatedStyle(() => {
    const v = view.get();
    const r = mixRect(
      cellRect(index, v.a, v.sA, v.gridTop, v.width),
      cellRect(index, v.b, v.sB, v.gridTop, v.width),
      progress.get()
    );
    const k = r.size / baseSize;
    // The list's tiles keep the same corner radius at every size.
    return { borderRadius: tileRadius / k, transform: [{ translateX: r.x }, { translateY: r.y }, { scale: k }] };
  });
  return (
    <Animated.View
      style={[styles.tile, { width: baseSize, height: baseSize, backgroundColor: colors.thumb }, tileStyle]}
    >
      {/* Only the photo: video lengths and other labels come back with the list once the zoom ends. */}
      {content}
    </Animated.View>
  );
});
ZoomTile.displayName = 'ZoomTile';

const styles = StyleSheet.create({
  clip: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  window: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  tile: { position: 'absolute', left: 0, top: 0, overflow: 'hidden', transformOrigin: 'left top' },
});
