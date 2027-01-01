import React from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '../ui/Text';
import { FolderOpen } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, SheetLayout, Space } from '../../theme';
import type { GalleryMediaItem, LoadedMedia } from '../../types';
import { BottomSheet, SheetModal } from '../ui';
import { SkeletonGrid } from '../ui/Skeleton';
import { GalleryFilterBar } from './GalleryFilterBar';
import { GalleryTile } from './GalleryTile';
import { NoAccessCard } from './NoAccessCard';
import { GALLERY_COLUMNS, TILE_GAP } from './galleryLayout';
import { tileSource, type ThumbStore } from './galleryThumbs';
import { useGallery } from './useGallery';
import { useGalleryThumbs, useThumb } from './useGalleryThumbs';
import { PressableScale } from '../../motion';

interface GalleryPickerSheetProps {
  visible: boolean;
  /** Shown in the title, e.g. the pack the sticker goes into. */
  title: string;
  onSelect: (media: LoadedMedia) => void;
  /** "Dateien": Android's own picker (Google Fotos, Dateien …). */
  onPickFiles: () => void;
  onClose: () => void;
}

const noop = async () => {};
/** Share of the window the sheet covers. */
const SHEET_SHARE = 0.88;

/** The app's gallery as a sheet (pack "+ Neu"), with a way out to the system picker. */
export const GalleryPickerSheet: React.FC<GalleryPickerSheetProps> = ({ visible, onClose, ...rest }) => (
  <SheetModal visible={visible} onClose={onClose}>
    {visible && <PickerBody onClose={onClose} {...rest} />}
  </SheetModal>
);

function PickerBody({ title, onSelect, onPickFiles, onClose }: Omit<GalleryPickerSheetProps, 'visible'>) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  // BottomSheet pads Space.lg on both sides and caps width at SheetLayout.maxWidth.
  const innerWidth = Math.min(width, SheetLayout.maxWidth) - Space.lg * 2;
  const tileSize = Math.floor((innerWidth - TILE_GAP * (GALLERY_COLUMNS - 1)) / GALLERY_COLUMNS);
  const g = useGallery({
    onSelectMedia: (media) => {
      onClose();
      onSelect(media);
    },
    onRefreshInbox: noop,
  });
  const { thumbs, onVisible } = useGalleryThumbs(g.items);
  const files = () => {
    onClose();
    onPickFiles();
  };

  return (
    <BottomSheet onDismiss={onClose} style={{ height: Math.round(height * SHEET_SHARE) }}>
      <View style={styles.head}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
          {title}
        </Text>
        <PressableScale
          onPress={files}
          accessibilityRole="button"
          style={[styles.files, { backgroundColor: colors.segment }]}
        >
          <FolderOpen size={18} color={colors.textPrimary} weight="bold" />
          <Text style={[styles.filesText, { color: colors.textPrimary }]}>Dateien</Text>
        </PressableScale>
      </View>

      {g.permissionDenied ? (
        <NoAccessCard onAllow={g.retryPermission} onPickSelection={files} />
      ) : (
        <>
          <GalleryFilterBar
            filter={g.filter}
            onSelectFilter={g.selectFilter}
            sortAsc={g.sortAsc}
            onToggleSort={g.toggleSort}
          />
          {/* The photo grid is the one list in a sheet: a whole gallery cannot grow the sheet. */}
          {/* eslint-disable-next-line sheets/sheet-no-scroll */}
          <FlatList
            style={styles.list}
            data={g.items}
            keyExtractor={(item) => item.id}
            numColumns={3}
            columnWrapperStyle={styles.columnWrap}
            onEndReached={g.handleEndReached}
            onEndReachedThreshold={0.6}
            onViewableItemsChanged={({ viewableItems }) => {
              const idx = viewableItems.map((v) => v.index ?? 0);
              if (idx.length > 0) onVisible(Math.min(...idx), Math.max(...idx));
            }}
            ListEmptyComponent={
              g.loading ? (
                <SkeletonGrid columns={GALLERY_COLUMNS} rows={SKELETON_ROWS} tileSize={tileSize} gap={TILE_GAP} />
              ) : (
                <Text style={[styles.empty, { color: colors.textSecondary }]}>Nichts gefunden.</Text>
              )
            }
            ListFooterComponent={
              g.loadingMore ? <ActivityIndicator color={colors.accent} style={styles.loader} /> : undefined
            }
            renderItem={({ item }) => (
              <PickerTile item={item} thumbs={thumbs} size={tileSize} onPress={() => g.handleTapGalleryItem(item)} />
            )}
          />
        </>
      )}
    </BottomSheet>
  );
}

interface PickerTileProps {
  item: GalleryMediaItem;
  thumbs: ThumbStore;
  size: number;
  onPress: () => void;
}

/** One photo of the picker; redraws by itself when its thumbnail arrives. */
function PickerTile({ item, thumbs, size, onPress }: PickerTileProps) {
  const thumb = useThumb(thumbs, item.id);
  return (
    <GalleryTile item={item} source={tileSource(item, thumb)} size={size} onPress={onPress} />
  );
}

/** Grey tiles while the photos load: enough to fill the sheet. */
const SKELETON_ROWS = 4;

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  title: { flex: 1, fontFamily: Fonts.bold, fontSize: FontSize.title },
  files: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    height: 36,
    paddingHorizontal: Space.md,
    borderRadius: Radii.pill,
  },
  filesText: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  list: { flex: 1 },
  columnWrap: { gap: TILE_GAP, marginBottom: TILE_GAP },
  loader: { paddingVertical: Space.xl },
  empty: { textAlign: 'center', paddingVertical: Space.xl, fontFamily: Fonts.regular, fontSize: FontSize.md },
});
