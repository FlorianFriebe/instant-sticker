import React, { useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, StyleSheet, View } from 'react-native';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { GestureDetector, useCompetingGestures } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useListIntro } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Space } from '../../theme';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import type { GalleryMediaItem, LoadedMedia } from '../../types';
import { CaptureInbox } from './CaptureInbox';
import { GalleryListEmpty } from './GalleryListEmpty';
import { NoAccessCard } from './NoAccessCard';
import { GalleryFilterSheet } from './GalleryFilterSheet';
import { GalleryFilterBar } from './GalleryFilterBar';
import { GalleryScrubber } from './GalleryScrubber';
import { GalleryTile } from './GalleryTile';
import { useMonthBar } from './useMonthBar';
import { MainHeader } from './MainHeader';
import { newStickerSources, NewStickerSheet } from './NewStickerSheet';
import { CELL_PAD, GRID_INSET, TILE_GAP, tileSizeFor } from './galleryLayout';
import { tileSource } from './galleryThumbs';
import { useGalleryThumbs } from './useGalleryThumbs';
import { useGalleryZoom } from './useGalleryZoom';
import { GalleryZoomLayer } from './GalleryZoomLayer';
import { GalleryPinchContext, GalleryScrollView } from './GalleryScrollView';
import { useGallery } from './useGallery';
import { GallerySelectionBar } from './GallerySelectionBar';
import { toggleSelected } from './gallerySelection';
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
  onOpenSettings: () => void;
  onRefreshInbox: () => Promise<void>;
  onRemoveInboxItem: (uri: string) => void;
  onClearInbox: () => void;
}

export const CreateTab: React.FC<CreateTabProps> = ({
  capturedInbox,
  watcherRunning,
  onSelectMedia,
  onToggleWatcher,
  onOpenSystemPicker,
  onTextSticker,
  onClipboardSticker,
  onOpenSettings,
  onRefreshInbox,
  onRemoveInboxItem,
  onClearInbox,
}) => {
  const { colors } = useTheme();
  const g = useGallery({ onSelectMedia, onRefreshInbox });
  const [newOpen, setNewOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  /** Multi-select (long press): picked gallery ids in tap order; null = not picking. */
  const [picked, setPicked] = useState<string[] | null>(null);
  /** Nothing left picked ends picking, so the numbers and the bar go away. */
  const updatePicked = (ids: string[]) => setPicked(ids.length > 0 ? ids : null);
  const listRef = useRef<FlashListRef<GalleryMediaItem>>(null);
  const thumbs = useGalleryThumbs(g.items);
  const grid = useGalleryZoom({
    count: g.items.length,
    scrollTo: (offset) => listRef.current?.scrollToOffset({ offset, animated: false }),
    enabled: picked === null,
  });
  const drag = useGalleryDragSelect({
    ids: g.items.map((it) => it.id),
    picked,
    onChange: updatePicked,
    listRef,
    columns: grid.columns,
  });
  const tileSize = tileSizeFor(grid.columns);
  const months = useMonthBar({ items: g.items, columns: grid.columns, gridTop: () => drag.scrollInfo().gridTop });
  // Two fingers change the grid size; a long press starts marking. Whichever starts first wins.
  const gridGesture = useCompetingGestures(grid.pinch, drag.gesture);

  useBackLayer(picked != null, () => setPicked(null), BackLevels.screen);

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
  // C3: the gallery builds up diagonally once, when its first photos arrive.
  const intro = useListIntro(g.items.length > 0);

  // Nothing caught and nothing in the gallery: show the full empty state.
  const nothingAtAll =
    !g.loading && g.items.length === 0 && g.filter === 'all' && capturedInbox.length === 0;

  const listHeader = (
    <View
      style={styles.listHeader}
      onLayout={(e) => {
        drag.onHeaderLayout(e);
        grid.onHeaderLayout(e);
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
    <GalleryListEmpty loading={g.loading} nothingAtAll={nothingAtAll} onOpenSystemPicker={onOpenSystemPicker} />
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
        sources={newStickerSources(onOpenSystemPicker, onTextSticker, onClipboardSticker)}
        onClose={() => setNewOpen(false)}
      />

      {g.permissionDenied ? (
        <View style={styles.content}>
          {listHeader}
          <NoAccessCard onAllow={g.retryPermission} onPickSelection={onOpenSystemPicker} />
        </View>
      ) : (
        <View style={[styles.grid, styles.clip]}>
          <GalleryPinchContext.Provider value={grid.pinch}>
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
                  // The tiles depend on the thumbnails and the selection, not only on the item.
                  extraData={{ thumbs, picked, columns: grid.columns }}
                  scrollEnabled={!drag.dragging && !grid.pinching}
                  onScroll={(e) => {
                    drag.onScroll(e);
                    months.scrollY.set(e.nativeEvent.contentOffset.y);
                    grid.scrollY.set(e.nativeEvent.contentOffset.y);
                  }}
                  onContentSizeChange={(_, h) => months.setContentHeight(h)}
                  scrollEventThrottle={16}
                  // A pinch sets its own offset after the column change.
                  maintainVisibleContentPosition={{ disabled: true }}
                  keyExtractor={(item) => item.id}
                  numColumns={grid.columns}
                  ListHeaderComponent={listHeader}
                  onViewableItemsChanged={({ viewableItems }) => {
                    const last = viewableItems.reduce((m, v) => Math.max(m, v.index ?? -1), -1);
                    grid.onShown(last);
                  }}
                  viewabilityConfig={VIEWABILITY}
                  onEndReached={g.handleEndReached}
                  onEndReachedThreshold={0.6}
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
                  renderItem={({ item, index }) => (
                    <View style={[styles.cell, { height: tileSize + TILE_GAP }]}>
                      <GalleryTile
                        item={item}
                        source={tileSource(item, thumbs[item.id])}
                        size={tileSize}
                        columns={grid.columns}
                        introIndex={intro ? index : -1}
                        pickedNumber={picked && picked.includes(item.id) ? picked.indexOf(item.id) + 1 : null}
                        onPress={() =>
                          picked ? updatePicked(toggleSelected(picked, item.id)) : g.handleTapGalleryItem(item)
                        }
                      />
                    </View>
                  )}
                />
              </View>
            </Animated.View>
          </GestureDetector>
          </GalleryPinchContext.Provider>
          <GalleryZoomLayer
            store={grid.morph}
            items={g.items}
            thumbs={thumbs}
            view={grid.view}
            progress={grid.progress}
            active={grid.active}
          />
          {months.visible && !picked ? (
            <GalleryScrubber
              scrollY={months.scrollY}
              maxScroll={months.maxScroll}
              trackHeight={months.trackHeight}
              labelAt={months.labelAt}
              onScrollTo={(offset) => listRef.current?.scrollToOffset({ offset, animated: false })}
            />
          ) : null}
        </View>
      )}

      {picked ? (
        <View style={styles.toastWrap}>
          <GallerySelectionBar count={picked.length} onCancel={() => setPicked(null)} onMake={makeFromPicked} />
        </View>
      ) : null}
    </View>
  );
};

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
  // Fixed row height (tile + gap below), so the list cannot drop the gap between rows.
  cell: { paddingHorizontal: CELL_PAD },
  footer: { alignItems: 'center', paddingTop: Space.md, paddingBottom: BOTTOM_NAV_SPACE + Space.md },
  toastWrap: {
    position: 'absolute',
    left: Space.lg,
    right: Space.lg,
    bottom: BOTTOM_NAV_SPACE + Space.sm,
  },
});
