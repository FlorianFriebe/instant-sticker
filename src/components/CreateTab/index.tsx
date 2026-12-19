/** "Erstellen" tab: header, Sticker-Magnet inbox and the gallery grid to pick a photo, video or GIF. */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { Motion, Space } from '../../theme';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import type { GalleryMediaItem, LoadedMedia } from '../../types';
import { CaptureInbox } from './CaptureInbox';
import { GalleryListEmpty } from './GalleryListEmpty';
import { NoAccessCard } from './NoAccessCard';
import { GalleryFilterSheet } from './GalleryFilterSheet';
import { GalleryFilterBar } from './GalleryFilterBar';
import { GalleryScrubber } from './GalleryScrubber';
import { GalleryCell } from './GalleryCell';
import { useMonthBar } from './useMonthBar';
import { MainHeader, MAIN_HEADER_HEIGHT } from './MainHeader';
import { newStickerSources, NewStickerSheet } from './NewStickerSheet';
import { CELL_PAD, GRID_INSET, skeletonRowsFor, tileSizeFor } from './galleryLayout';
import { useGalleryThumbs } from './useGalleryThumbs';
import { useGalleryZoom } from './useGalleryZoom';
import { GalleryZoomLayer } from './GalleryZoomLayer';
import { GalleryScrollRef, GalleryScrollView } from './GalleryScrollView';
import { useLiveScroll } from './useLiveScroll';
import { useGallery } from './useGallery';
import { GallerySelectionBar } from './GallerySelectionBar';
import { canMakeSlideshow, toggleSelected } from './gallerySelection';
import { useSlideshow } from './useSlideshow';
import { Toast } from '../ui';
import { useGalleryDragSelect } from './useGalleryDragSelect';
import { WaStickerBridge } from '../../native/waSticker';
import { logHandledError } from '../../native/crashLog';
import { BackLevels, useBackLayer } from '../../navigation';

interface CreateTabProps {
  capturedInbox: LoadedMedia[];
  watcherRunning: boolean;
  onSelectMedia: (media: LoadedMedia) => void;
  onToggleWatcher: () => void;
  onOpenSystemPicker: () => void;
  /** "Nur Text": opens the editor on an empty canvas. */
  onTextSticker: () => void;
  /** "Aus Zwischenablage": opens the copied image in the editor. */
  onClipboardSticker: () => void;
  /** "Foto aufnehmen" in the "+" sheet. */
  onCameraSticker: () => void;
  onOpenSettings: () => void;
  onRefreshInbox: () => Promise<void>;
  onRemoveInboxItem: (uri: string) => void;
  onClearInbox: () => void;
  /** "+" → "Neues Pack": opens the Packs tab with its new-pack sheet. */
  onNewPack: () => void;
  /** Tap on the open "Erstellen" tab: each new time stamp scrolls the gallery to the top. */
  scrollTopRequest?: number | null;
}

/** Approximate height of the filter bar + listHeader vertical padding for initial skeleton sizing. */
const FILTER_HEADER_ESTIMATE = 34 + Space.md * 2;

/** Memoised: App passes stable callbacks, so the tab redraws only when its own data changes. */
export const CreateTab = memo(function CreateTab({
  capturedInbox,
  watcherRunning,
  onSelectMedia,
  onToggleWatcher,
  onOpenSystemPicker,
  onTextSticker,
  onClipboardSticker,
  onCameraSticker,
  onOpenSettings,
  onRefreshInbox,
  onRemoveInboxItem,
  onClearInbox,
  onNewPack,
  scrollTopRequest = null,
}: CreateTabProps) {
  const { colors } = useTheme();
  const g = useGallery({ onSelectMedia, onRefreshInbox });
  const slideshow = useSlideshow(onSelectMedia);
  const [newOpen, setNewOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  /** Multi-select (long press): picked gallery ids in tap order; null = not picking. */
  const [picked, setPicked] = useState<string[] | null>(null);
  /** Nothing left picked ends picking, so the numbers and the bar go away. */
  const updatePicked = (ids: string[]) => setPicked(ids.length > 0 ? ids : null);
  const listRef = useRef<FlashListRef<GalleryMediaItem>>(null);
  useEffect(() => {
    if (scrollTopRequest !== null) listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, [scrollTopRequest]);
  const live = useLiveScroll();
  const win = useWindowDimensions();
  const grid = useGalleryZoom({
    count: g.items.length,
    scrollY: live.scrollY,
    scrollTo: (offset) => listRef.current?.scrollToOffset({ offset, animated: false }),
    enabled: picked === null,
    width: win.width,
    height: win.height,
  });
  const tileSize = tileSizeFor(grid.columns, grid.width);
  const tileFadeMs = useReducedMotion() ? 0 : Motion.fadeMs;
  const drawDistance = Math.max(500, Math.round(win.height * 0.75));
  const skeletonRows = skeletonRowsFor(tileSize, Math.max(0, win.height - MAIN_HEADER_HEIGHT - FILTER_HEADER_ESTIMATE));
  const { thumbs, onVisible } = useGalleryThumbs(g.items, grid.columns * skeletonRows, grid.pinching);
  const itemIds = useMemo(() => g.items.map((it) => it.id), [g.items]);
  const drag = useGalleryDragSelect({
    ids: itemIds,
    picked,
    onChange: updatePicked,
    listRef,
    columns: grid.columns,
    width: grid.width,
  });
  const months = useMonthBar({
    scrollY: live.scrollY,
    items: g.items,
    columns: grid.columns,
    width: grid.width,
    gridTop: () => drag.scrollInfo().gridTop,
  });
  // Two fingers change the grid size; a long press starts marking. Whichever starts first wins.
  const gridGesture = useCompetingGestures(grid.pinch, drag.gesture);

  useBackLayer(picked != null, () => setPicked(null), BackLevels.screen);

  // One stable tap handler for every cell, so a cell only redraws when its own props change.
  const tap = useRef<(item: GalleryMediaItem) => void>(() => undefined);
  useEffect(() => {
    tap.current = (item) => (picked ? updatePicked(toggleSelected(picked, item.id)) : g.handleTapGalleryItem(item));
  });
  const onTap = useCallback((item: GalleryMediaItem) => tap.current(item), []);

  // Stable list callbacks and memoised extraData prevent scroll-time re-renders (content size,
  // pagination) from redrawing every visible tile.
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
  const renderCell = useCallback(
    ({ item }: { item: GalleryMediaItem }) => (
      <GalleryCell
        item={item}
        thumbs={thumbs}
        size={tileSize}
        fadeMs={tileFadeMs}
        pickedNumber={pickedIndex?.get(item.id) ?? null}
        onTap={onTap}
      />
    ),
    [thumbs, tileSize, tileFadeMs, pickedIndex, onTap]
  );

  const makeFromPicked = async () => {
    const chosen = (picked ?? [])
      .map((id) => g.items.find((it) => it.id === id))
      .filter((it): it is NonNullable<typeof it> => it != null);
    setPicked(null);
    const [first, ...rest] = chosen;
    if (!first) return;
    if (rest.length > 0) {
      try {
        await WaStickerBridge.queueInInbox(rest.map((it) => it.uri));
        await onRefreshInbox();
      } catch (e) {
        logHandledError('Auswahl in die Inbox legen', e);
      }
    }
    await g.handleTapGalleryItem(first);
  };

  const pickedKinds = (picked ?? []).map((id) => g.items.find((it) => it.id === id)?.kind ?? 'video');
  const makeSlideshow = () => {
    const uris = (picked ?? []).flatMap((id) => g.items.find((it) => it.id === id)?.uri ?? []);
    setPicked(null);
    slideshow.make(uris);
  };

  // Nothing caught and nothing in the gallery: show the full empty state.
  const nothingAtAll =
    !g.loading && g.items.length === 0 && g.filter === 'all' && capturedInbox.length === 0;

  const listHeader = (
    <View
      style={styles.listHeader}
      onLayout={(e) => {
        drag.onHeaderLayout(e);
        grid.onHeaderLayout(e);
        months.setHeaderHeight(e.nativeEvent.layout.height);
      }}
    >
      {capturedInbox.length > 0 && (
        <CaptureInbox
          items={capturedInbox}
          onSelectMedia={onSelectMedia}
          onRemoveItem={onRemoveInboxItem}
          onClear={onClearInbox}
        />
      )}
      {!nothingAtAll && (
        <GalleryFilterBar
          filter={g.filter}
          onSelectFilter={g.selectFilter}
          sortAsc={g.sortAsc}
          onToggleSort={g.toggleSort}
          onOpenFilters={() => setFiltersOpen(true)}
          filtersActive={g.dateChoice.kind !== 'all' || g.sortAsc}
        />
      )}
    </View>
  );

  const listEmpty = (
    <GalleryListEmpty
      loading={g.loading}
      columnsReady={grid.ready}
      columns={grid.columns}
      rows={skeletonRows}
      tileSize={tileSize}
      nothingAtAll={nothingAtAll}
      onOpenSystemPicker={onOpenSystemPicker}
    />
  );

  return (
    // No background of its own: the shell's colour shows through, and with it
    // the orange header surface behind both tabs (HeaderMorph).
    <View style={styles.root}>
      <MainHeader
        watcherRunning={watcherRunning}
        onToggleWatcher={onToggleWatcher}
        onNewSticker={() => setNewOpen(true)}
        onOpenSettings={onOpenSettings}
      />
      <GalleryFilterSheet
        visible={filtersOpen}
        date={g.dateChoice}
        sortAsc={g.sortAsc}
        onApply={(date, asc) => {
          setFiltersOpen(false);
          g.selectDate(date);
          if (asc !== g.sortAsc) g.toggleSort();
        }}
        onClose={() => setFiltersOpen(false)}
      />
      <NewStickerSheet
        visible={newOpen}
        sources={newStickerSources({
          onPickFiles: onOpenSystemPicker,
          onCamera: onCameraSticker,
          onTextOnly: onTextSticker,
          onClipboard: onClipboardSticker,
        })}
        onNewPack={onNewPack}
        onClose={() => setNewOpen(false)}
      />

      {g.permissionDenied ? (
        <View style={styles.content}>
          {listHeader}
          <NoAccessCard onAllow={g.retryPermission} onPickSelection={onOpenSystemPicker} />
        </View>
      ) : (
        <GalleryScrollRef.Provider value={live.ref as (view: never) => unknown}>
        <View style={[styles.grid, styles.clip]}>
          <GestureDetector gesture={gridGesture}>
            <Animated.View style={[styles.grid, grid.listStyle]} onLayout={grid.onGridLayout}>
              <View style={styles.inset} onLayout={(e) => {
                drag.onListLayout(e);
                months.setListHeight(e.nativeEvent.layout.height);
              }}>
                <FlashList
                  ref={listRef}
                  renderScrollComponent={GalleryScrollView}
                  data={g.items}
                  drawDistance={drawDistance}
                  // The tiles depend on the selection, not only on the item (thumbnails come per tile).
                  extraData={listExtra}
                  scrollEnabled={!drag.dragging && !grid.pinching}
                  onScroll={handleListScroll}
                  // Only the month bar on the right edge: no second, system scroll bar.
                  showsVerticalScrollIndicator={false}
                  onContentSizeChange={(_, h) => months.setContentHeight(h)}
                  scrollEventThrottle={16}
                  // A pinch sets its own offset after the column change.
                  maintainVisibleContentPosition={{ disabled: true }}
                  keyExtractor={keyById}
                  numColumns={grid.columns}
                  ListHeaderComponent={listHeader}
                  onViewableItemsChanged={handleViewable}
                  viewabilityConfig={VIEWABILITY}
                  onEndReached={g.handleEndReached}
                  onEndReachedThreshold={END_REACHED_SCREENS}
                  refreshControl={
                    <RefreshControl
                      refreshing={g.refreshing}
                      onRefresh={g.handleManualRefresh}
                      colors={[colors.accent]}
                      progressBackgroundColor={colors.card}
                    />
                  }
                  ListEmptyComponent={listEmpty}
                  ListFooterComponent={
                    <View style={styles.footer} onLayout={grid.onFooterLayout}>
                      {g.loadingMore ? <ActivityIndicator color={colors.accent} size="small" /> : null}
                    </View>
                  }
                  renderItem={renderCell}
                />
              </View>
            </Animated.View>
          </GestureDetector>
          <GalleryZoomLayer
            store={grid.morph}
            items={g.items}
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
      )}

      {picked ? (
        <View style={styles.toastWrap}>
          <GallerySelectionBar
            count={picked.length}
            onCancel={() => setPicked(null)}
            onMake={makeFromPicked}
            onMakeAnimation={canMakeSlideshow(pickedKinds) ? makeSlideshow : undefined}
          />
        </View>
      ) : slideshow.making ? (
        <View style={styles.toastWrap}>
          <Toast message="Animation wird aus den Fotos gebaut …" />
        </View>
      ) : null}
    </View>
  );
});

const keyById = (item: GalleryMediaItem) => item.id;

/** The next page loads while two screens of photos are still ahead, so a fast fling does not stop at the end. */
const END_REACHED_SCREENS = 2;

/** Any visible part counts, at once: the zoom hand-over waits for the last tile on screen. */
const VIEWABILITY = { itemVisiblePercentThreshold: 1, minimumViewTime: 0 };

const styles = StyleSheet.create({
  root: { flex: 1 },
  grid: { flex: 1 },
  // While zooming the list moves with the photos; it must never draw over the header.
  clip: { overflow: 'hidden' },
  content: {
    paddingHorizontal: Space.lg,
    paddingTop: Space.md,
    paddingBottom: BOTTOM_NAV_SPACE + Space.md,
  },
  // Inside the inset list: back to Space.lg from the screen edge, Space.md above and below.
  listHeader: { gap: Space.md, paddingHorizontal: CELL_PAD, paddingTop: Space.md, paddingBottom: Space.md },
  inset: { flex: 1, paddingHorizontal: GRID_INSET },
  footer: { alignItems: 'center', paddingTop: Space.md, paddingBottom: BOTTOM_NAV_SPACE + Space.md },
  toastWrap: {
    position: 'absolute',
    left: Space.lg,
    right: Space.lg,
    bottom: BOTTOM_NAV_SPACE + Space.sm,
  },
});
