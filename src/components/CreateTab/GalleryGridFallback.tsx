/** FlashList-based gallery grid fallback used outside Android and in Jest component tests. */
import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { GestureDetector, useCompetingGestures } from 'react-native-gesture-handler';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useTheme } from '../../ThemeContext';
import { gridTileRadius, HeaderLayout, Motion, Space } from '../../theme';
import type { WindowRect } from '../../motion/measure';
import type { GalleryMediaItem } from '../../types';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import { GalleryCell } from './GalleryCell';
import { GalleryListEmpty } from './GalleryListEmpty';
import { GalleryScrollRef, GalleryScrollView } from './GalleryScrollView';
import { GalleryScrubber } from './GalleryScrubber';
import { GalleryZoomLayer } from './GalleryZoomLayer';
import { MAIN_HEADER_HEIGHT } from './MainHeader';
import { GRID_EDGE_INSET, GRID_INSET, skeletonRowsFor, tileSizeFor } from './galleryLayout';
import { toggleSelected } from './gallerySelection';
import { useGalleryDragSelect } from './useGalleryDragSelect';
import { useGalleryThumbs } from './useGalleryThumbs';
import { useGalleryZoom } from './useGalleryZoom';
import { useLiveScroll } from './useLiveScroll';
import { useMonthBar } from './useMonthBar';

const FILTER_HEADER_ESTIMATE = 34 + Space.md * 2;
const END_REACHED_SCREENS = 2;
const VIEWABILITY = { itemVisiblePercentThreshold: 1, minimumViewTime: 0 };
const keyById = (item: GalleryMediaItem) => item.id;

interface GalleryGridFallbackProps {
  items: GalleryMediaItem[];
  loading: boolean;
  loadingMore: boolean;
  refreshing: boolean;
  nothingAtAll: boolean;
  picked: string[] | null;
  onChangePicked: (ids: string[]) => void;
  onTapItem: (item: GalleryMediaItem, origin: WindowRect | null) => void;
  onEndReached: () => void;
  onRefresh: () => void;
  onOpenSystemPicker: () => void;
  listHeader: React.ReactElement;
  scrollTopRequest: number | null;
}

/** React-side FlashList grid kept as non-Android/Jest fallback when NativeGalleryGridView is absent. */
export function GalleryGridFallback({
  items,
  loading,
  loadingMore,
  refreshing,
  nothingAtAll,
  picked,
  onChangePicked,
  onTapItem,
  onEndReached,
  onRefresh,
  onOpenSystemPicker,
  listHeader,
  scrollTopRequest,
}: GalleryGridFallbackProps) {
  const { colors } = useTheme();
  const listRef = useRef<FlashListRef<GalleryMediaItem>>(null);
  useEffect(() => {
    if (scrollTopRequest !== null) listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, [scrollTopRequest]);

  const live = useLiveScroll();
  const win = useWindowDimensions();
  const grid = useGalleryZoom({
    count: items.length,
    scrollY: live.scrollY,
    scrollTo: (offset) => listRef.current?.scrollToOffset({ offset, animated: false }),
    enabled: picked === null,
    width: win.width,
    height: win.height,
  });
  const tileSize = tileSizeFor(grid.columns, grid.width);
  const tileFadeMs = useReducedMotion() ? 0 : Motion.fadeMs;
  const skeletonRows = skeletonRowsFor(tileSize, Math.max(0, win.height - MAIN_HEADER_HEIGHT - FILTER_HEADER_ESTIMATE));
  const { thumbs, onVisible } = useGalleryThumbs(items, grid.columns * skeletonRows, grid.pinching);
  const itemIds = useMemo(() => items.map((it) => it.id), [items]);
  const drag = useGalleryDragSelect({
    ids: itemIds,
    picked,
    onChange: onChangePicked,
    listRef,
    columns: grid.columns,
    width: grid.width,
  });
  const months = useMonthBar({
    scrollY: live.scrollY,
    items,
    columns: grid.columns,
    width: grid.width,
    gridTop: () => drag.scrollInfo().gridTop,
  });
  const gridGesture = useCompetingGestures(grid.pinch, drag.gesture);

  const tap = useRef<(item: GalleryMediaItem, origin: WindowRect | null) => void>(() => undefined);
  useEffect(() => {
    tap.current = (item, origin) => (picked ? onChangePicked(toggleSelected(picked, item.id)) : onTapItem(item, origin));
  });
  const onTap = useCallback((item: GalleryMediaItem, origin: WindowRect | null) => tap.current(item, origin), []);

  const pickedIndex = useMemo(() => {
    if (!picked) return null;
    const map = new Map<string, number>();
    picked.forEach((id, i) => map.set(id, i + 1));
    return map;
  }, [picked]);
  const listExtra = useMemo(() => ({ pickedIndex, columns: grid.columns }), [pickedIndex, grid.columns]);

  const scrollHandlers = useRef({ drag: drag.onScroll, live: live.onScroll, shown: grid.onShown, visible: onVisible });
  useEffect(() => {
    scrollHandlers.current = { drag: drag.onScroll, live: live.onScroll, shown: grid.onShown, visible: onVisible };
  });
  const handleListScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollHandlers.current.drag(e);
    scrollHandlers.current.live(e);
  }, []);
  const handleViewable = useCallback(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    const last = viewableItems.reduce((m, v) => Math.max(m, v.index ?? -1), -1);
    const first = viewableItems.reduce((m, v) => Math.min(m, v.index ?? m), last);
    scrollHandlers.current.shown(last);
    scrollHandlers.current.visible(first, last);
  }, []);
  const tileRadius = gridTileRadius(grid.columns);
  const renderCell = useCallback(
    ({ item }: { item: GalleryMediaItem }) => (
      <GalleryCell
        item={item}
        thumbs={thumbs}
        size={tileSize}
        radius={tileRadius}
        fadeMs={tileFadeMs}
        pickedNumber={pickedIndex?.get(item.id) ?? null}
        selecting={pickedIndex !== null}
        onTap={onTap}
      />
    ),
    [thumbs, tileSize, tileRadius, tileFadeMs, pickedIndex, onTap]
  );

  const wrappedHeader = (
    <View
      style={styles.listHeader}
      onLayout={(e) => {
        drag.onHeaderLayout(e);
        grid.onHeaderLayout(e);
        months.setHeaderHeight(e.nativeEvent.layout.height);
      }}
    >
      {listHeader}
    </View>
  );

  const listEmpty = (
    <GalleryListEmpty
      loading={loading}
      columnsReady={grid.ready}
      columns={grid.columns}
      rows={skeletonRows}
      tileSize={tileSize}
      nothingAtAll={nothingAtAll}
      onOpenSystemPicker={onOpenSystemPicker}
    />
  );

  return (
    <GalleryScrollRef.Provider value={live.ref as (view: never) => unknown}>
      <View style={[styles.grid, styles.clip]}>
        <GestureDetector gesture={gridGesture}>
          <Animated.View style={[styles.grid, grid.listStyle]} onLayout={grid.onGridLayout}>
            <View
              style={styles.inset}
              onLayout={(e) => {
                drag.onListLayout(e);
                months.setListHeight(e.nativeEvent.layout.height);
              }}
            >
              <FlashList
                ref={listRef}
                renderScrollComponent={GalleryScrollView}
                data={items}
                extraData={listExtra}
                scrollEnabled={!drag.dragging && !grid.pinching}
                onScroll={handleListScroll}
                showsVerticalScrollIndicator={false}
                onContentSizeChange={(_, h) => months.setContentHeight(h)}
                scrollEventThrottle={16}
                maintainVisibleContentPosition={{ disabled: true }}
                keyExtractor={keyById}
                numColumns={grid.columns}
                ListHeaderComponent={wrappedHeader}
                onViewableItemsChanged={handleViewable}
                viewabilityConfig={VIEWABILITY}
                onEndReached={onEndReached}
                onEndReachedThreshold={END_REACHED_SCREENS}
                refreshControl={
                  <RefreshControl
                    refreshing={refreshing}
                    progressViewOffset={HeaderLayout.overlap}
                    onRefresh={onRefresh}
                    colors={[colors.accent]}
                    progressBackgroundColor={colors.card}
                  />
                }
                ListEmptyComponent={listEmpty}
                ListFooterComponent={
                  <View style={styles.footer} onLayout={grid.onFooterLayout}>
                    {loadingMore ? <ActivityIndicator color={colors.accent} size="small" /> : null}
                  </View>
                }
                renderItem={renderCell}
              />
            </View>
          </Animated.View>
        </GestureDetector>
        <GalleryZoomLayer
          store={grid.morph}
          items={items}
          thumbs={thumbs}
          view={grid.view}
          progress={grid.progress}
          active={grid.active}
          shown={grid.layerShown}
        />
        {months.visible && !picked ? (
          <GalleryScrubber
            scrollY={months.scrollY}
            maxScroll={months.maxScroll}
            top={months.trackTop}
            trackHeight={months.trackHeight}
            labelAt={months.labelAt}
            onScrollTo={(offset) => listRef.current?.scrollToOffset({ offset, animated: false })}
          />
        ) : null}
      </View>
    </GalleryScrollRef.Provider>
  );
}

const styles = StyleSheet.create({
  grid: { flex: 1 },
  // Starts under the header, whose round corners cut the pictures off.
  clip: { overflow: 'hidden', marginTop: -HeaderLayout.overlap },
  listHeader: { gap: Space.md, paddingHorizontal: GRID_EDGE_INSET, paddingTop: HeaderLayout.overlap + Space.md, paddingBottom: Space.md },
  inset: { flex: 1, paddingHorizontal: GRID_INSET },
  footer: { alignItems: 'center', paddingTop: Space.md, paddingBottom: BOTTOM_NAV_SPACE + Space.md },
});
