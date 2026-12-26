/**
 * "Alle Sticker" in the Packs tab: every sticker of every pack in one grid, with search,
 * favourites, recently opened and GIF / picture filters; long press selects for "Favorit" and
 * "In Pack kopieren" (copies stay independent of each other).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, StyleSheet, View, useWindowDimensions, type ScrollViewProps } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useGalleryZoom } from '../CreateTab/useGalleryZoom';
import { useLiveScroll } from '../CreateTab/useLiveScroll';
import { GalleryScrubber } from '../CreateTab/GalleryScrubber';
import { GridZoomLayer } from '../CreateTab/GalleryZoomLayer';
import { GalleryScrollRef, GalleryScrollView } from '../CreateTab/GalleryScrollView';
import { tileSizeFor } from '../CreateTab/galleryLayout';
import { Heart } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, GridLayout, gridTileRadius, Space } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import { type BottomBarOverlay, NAV_BAR_BOTTOM } from '../navMetrics';
import { stickerStillUri } from '../PacksTab/stickerUri';
import { StickerTile, TextField } from '../ui';
import { Text } from '../ui/Text';
import { AllStickersBar } from './AllStickersBar';
import type { DuplicateStickerGroup, StickerEntry } from './allStickers';
import { DuplicateGroupCard } from './DuplicateGroupCard';
import { LibraryFilters } from './LibraryFilters';
import { CopyPickSheet } from './CopyPickSheet';
import { useAllStickers } from './useAllStickers';

const HEART = 14;
const renderLibraryScroll = (props: ScrollViewProps) => <GalleryScrollView {...props} />;
const VIEWABILITY = { itemVisiblePercentThreshold: 1, minimumViewTime: 0 };

interface AllStickersViewProps {
  packs: StickerPackInfo[];
  /** The "Pack-Liste | Alle Sticker" switch, drawn above the search; `offset` tells where the list stands. */
  viewSwitch: (offset: () => number) => React.ReactNode;
  /** Part of the list that lies under the header (dp). */
  coveredTop: number;
  /** Where the list starts (dp): as far down as the pack list was, so the switch keeps its place. */
  startOffset: number;
  onOpenSticker: (packId: string, fileName: string) => void;
  onRefresh: () => Promise<void> | void;
  showToast: (message: string) => void;
  onActionBar?: (bar: BottomBarOverlay | null) => void;
}

export const AllStickersView: React.FC<AllStickersViewProps> = ({ packs, viewSwitch, coveredTop, startOffset, onOpenSticker, onRefresh, showToast, onActionBar }) => {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const s = useAllStickers({ packs, onRefresh, showToast });
  const list = useRef<FlatList<StickerEntry | DuplicateStickerGroup>>(null);
  const live = useLiveScroll();
  const [viewHeight, setViewHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);
  const scrollTo = useCallback((offset: number) => list.current?.scrollToOffset({ offset, animated: false }), []);
  const maxScroll = Math.max(0, contentHeight - viewHeight);
  const trackHeight = Math.max(0, viewHeight - headerHeight - NAV_BAR_BOTTOM);

  useEffect(() => {
    if (!onActionBar) return;
    if (!s.selecting) {
      onActionBar(null);
      return;
    }
    onActionBar({
      key: 'all-stickers',
      desiredWidth: 320,
      content: (
        <AllStickersBar
          embedded
          busy={s.busy}
          allFavorite={s.allFavorite}
          onFavorite={s.favorite}
          onCopy={s.startCopy}
          onDone={s.clear}
        />
      ),
    });
    return () => onActionBar(null);
  }, [onActionBar, s.selecting, s.busy, s.allFavorite, s.favorite, s.startCopy, s.clear]);
  const grid = useGalleryZoom({
    count: s.shown.length, scrollY: live.scrollY, scrollTo,
    enabled: s.filter !== 'duplicates' && !s.selecting, width, height, storagePrefix: 'allStickers.',
  });
  const shown = useRef(grid.onShown);
  useEffect(() => { shown.current = grid.onShown; }, [grid.onShown]);
  const onViewable = useCallback(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    shown.current(viewableItems.reduce((last, item) => Math.max(last, item.index ?? -1), -1));
  }, []);
  const columns = grid.columns;
  const tile = tileSizeFor(columns, width);
  const tileRadius = gridTileRadius(columns);
  const favorites = new Set(s.favorites);
  const grouped = s.filter === 'duplicates';

  const empty =
    s.filter === 'favorites'
      ? 'Noch keine Favoriten. Halte einen Sticker gedrückt und tippe auf „Favorit“.'
      : s.filter === 'recent'
        ? 'Hier landen Sticker, die du groß angesehen hast.'
        : s.query.trim()
          ? 'Nichts gefunden.'
          : 'Noch keine Sticker.';

  return (
    <View style={styles.root}>
      <GalleryScrollRef.Provider value={live.ref as (view: never) => unknown}>
      <GestureDetector gesture={grid.pinch}>
      <Animated.View
        style={[styles.root, grid.listStyle]}
        onLayout={(e) => {
          setViewHeight(e.nativeEvent.layout.height);
          grid.onGridLayout(e);
        }}
      >
      <FlatList<StickerEntry | DuplicateStickerGroup>
        ref={list}
        contentOffset={{ x: 0, y: startOffset }}
        renderScrollComponent={renderLibraryScroll}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={(_w, h) => setContentHeight(h)}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={VIEWABILITY}
        onScroll={live.onScroll}
        scrollEventThrottle={16}
        scrollEnabled={!grid.pinching}
        key={grouped ? 'duplicates' : columns}
        data={grouped ? s.groups : s.shown}
        numColumns={grouped ? 1 : columns}
        keyExtractor={(e) => e.key}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, grouped && styles.groups]}
        columnWrapperStyle={grouped ? undefined : styles.row}
        ListHeaderComponent={
          <View
            style={[styles.head, { paddingTop: coveredTop + Space.md }]}
            onLayout={(e) => {
              setHeaderHeight(e.nativeEvent.layout.height);
              grid.onHeaderLayout(e);
            }}
          >
            {viewSwitch(() => live.scrollY.get())}
            <TextField
              value={s.query}
              onChangeText={s.setQuery}
              placeholder="Suchen: lol, müde, 🔥 oder ein Pack-Name"
              returnKeyType="search"
            />
            <LibraryFilters filter={s.filter} hasDuplicates={s.hasDuplicates} onSelect={s.setFilter} />
          </View>
        }
        ListFooterComponent={<View style={styles.footer} onLayout={grid.onFooterLayout} />}
        ListEmptyComponent={<Text style={[styles.empty, { color: colors.textSecondary }]}>{empty}</Text>}
        renderItem={({ item, index }) => 'members' in item ? (
          <DuplicateGroupCard group={item} busy={s.busy} hint={index === 0} onDelete={(group, keep) => void s.removeCopies(group, keep)} />
        ) : (
          <View style={styles.cell}>
          <StickerTile
            uri={stickerStillUri(item.sticker)} hasSound={item.sticker.hasSound}
            size={tile}
            radius={tileRadius}
            selected={s.selecting ? s.selected.includes(item.key) : undefined}
            accessibilityLabel={`Sticker aus ${item.pack.name}`}
            onPress={() => (s.selecting ? s.toggle(item.key) : onOpenSticker(item.pack.identifier, item.sticker.fileName))}
            onLongPress={() => s.toggle(item.key)}
          >
            {favorites.has(item.key) ? (
              <View style={styles.heart} pointerEvents="none">
                <Heart size={HEART} color={colors.accent} weight="fill" />
              </View>
            ) : null}
          </StickerTile>
          </View>
        )}
      />
      </Animated.View>
      </GestureDetector>
      <GridZoomLayer store={grid.morph} items={s.shown} itemKey={(item) => item.key}
        tileRadius={tileRadius}
        renderTile={(item, size) => <StickerTile uri={stickerStillUri(item.sticker)} hasSound={item.sticker.hasSound} size={size} radius={tileRadius} />}
        view={grid.view} progress={grid.progress} active={grid.active} shown={grid.layerShown} />
      </GalleryScrollRef.Provider>
      {!s.selecting && maxScroll > Space.md && trackHeight > 64 ? (
        <GalleryScrubber
          accessibilityLabel="Alle Sticker schnell scrollen"
          top={headerHeight}
          scrollY={live.scrollY}
          maxScroll={maxScroll}
          trackHeight={trackHeight}
          onScrollTo={scrollTo}
        />
      ) : null}
      {!onActionBar && s.selecting ? (
        <View style={styles.bar}>
          <AllStickersBar
            busy={s.busy}
            allFavorite={s.allFavorite}
            onFavorite={s.favorite}
            onCopy={s.startCopy}
            onDone={s.clear}
          />
        </View>
      ) : null}
      <CopyPickSheet
        visible={s.copyOpen}
        count={s.count}
        targets={s.targets}
        busy={s.busy}
        onPick={(p) => void s.copyTo(p)}
        onClose={s.closeCopy}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, overflow: "hidden" },
  content: { paddingHorizontal: GridLayout.edgeInset },
  groups: { gap: Space.sm },
  cell: { marginBottom: GridLayout.gap },
  footer: { height: BOTTOM_NAV_SPACE + Space.xl },
  row: { gap: GridLayout.gap },
  // As wide as the pack list's rows: the switch keeps its place when the views change.
  head: { gap: Space.md, paddingBottom: Space.sm, paddingHorizontal: Space.lg - GridLayout.edgeInset },
  empty: { fontFamily: Fonts.regular, fontSize: FontSize.md, textAlign: 'center', paddingVertical: Space.xl },
  heart: { position: 'absolute', top: Space.xs, right: Space.xs },
  bar: { position: 'absolute', left: Space.lg, right: Space.lg, bottom: BOTTOM_NAV_SPACE + Space.sm },
});
