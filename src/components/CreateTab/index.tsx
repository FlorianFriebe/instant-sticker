import React from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Broadcast, Image as ImageIcon, Images } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import type { LoadedMedia } from '../../types';
import { Toast } from '../ui';
import { CaptureInbox } from './CaptureInbox';
import { EmptyState } from './EmptyState';
import { GalleryFilterBar } from './GalleryFilterBar';
import { GalleryTile } from './GalleryTile';
import { MainHeader } from './MainHeader';
import { TILE_GAP } from './galleryLayout';
import { useGallery } from './useGallery';

interface CreateTabProps {
  capturedInbox: LoadedMedia[];
  watcherRunning: boolean;
  onSelectMedia: (media: LoadedMedia) => void;
  onToggleWatcher: () => void;
  onOpenSystemPicker: () => void;
  onOpenSettings: () => void;
  onRefreshInbox: () => Promise<void>;
  onRemoveInboxItem: (uri: string) => void;
  onClearInbox: () => void;
}

const ICON_LG = 32;

export const CreateTab: React.FC<CreateTabProps> = ({
  capturedInbox,
  watcherRunning,
  onSelectMedia,
  onToggleWatcher,
  onOpenSystemPicker,
  onOpenSettings,
  onRefreshInbox,
  onRemoveInboxItem,
  onClearInbox,
}) => {
  const { colors } = useTheme();
  const g = useGallery({ onSelectMedia, onRefreshInbox });

  // Nothing caught and nothing in the gallery: show the full empty state.
  const nothingAtAll =
    !g.loading && g.items.length === 0 && g.filter === 'all' && capturedInbox.length === 0;

  const galleryButton = {
    actionLabel: 'Aus Galerie wählen',
    actionIcon: <Images size={18} color={colors.accentOn} weight="regular" />,
    onAction: onOpenSystemPicker,
  };

  const listHeader = (
    <View style={styles.listHeader}>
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
        />
      )}
    </View>
  );

  const listEmpty = g.loading ? (
    <View style={styles.loaderBox}>
      <ActivityIndicator color={colors.accent} />
    </View>
  ) : nothingAtAll ? (
    <EmptyState
      icon={<Broadcast size={ICON_LG} color={colors.accent} weight="regular" />}
      title="Noch keine Aufnahmen"
      text="Mach einen Screenshot oder eine Bildschirmaufnahme. Sticker-Fang legt sie hier ab."
      {...galleryButton}
    />
  ) : (
    <Text style={[styles.noMatch, { color: colors.textSecondary }]}>
      Nichts für diesen Filter gefunden.
    </Text>
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <MainHeader
        watcherRunning={watcherRunning}
        onToggleWatcher={onToggleWatcher}
        onOpenSystemPicker={onOpenSystemPicker}
        onOpenSettings={onOpenSettings}
      />

      {g.permissionDenied ? (
        <View style={styles.content}>
          {listHeader}
          <EmptyState
            icon={<ImageIcon size={ICON_LG} color={colors.accent} weight="regular" />}
            title="Kein Zugriff auf Fotos"
            text="Erlaube den Zugriff auf Fotos und Videos, dann siehst du sie hier."
            actionLabel="Zugriff erlauben"
            onAction={g.retryPermission}
          />
        </View>
      ) : (
        <FlatList
          data={g.items}
          keyExtractor={(item) => item.id}
          numColumns={3}
          ListHeaderComponent={listHeader}
          contentContainerStyle={styles.content}
          columnWrapperStyle={styles.columnWrap}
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
            g.loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator color={colors.accent} size="small" />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => (
            <GalleryTile item={item} onPress={() => g.handleTapGalleryItem(item)} />
          )}
        />
      )}

      {g.toastMsg && (
        <View style={styles.toastWrap} pointerEvents="none">
          <Toast message={g.toastMsg} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: Space.lg,
    paddingTop: Space.md,
    paddingBottom: Space.xl,
  },
  listHeader: { gap: Space.md, marginBottom: Space.md },
  columnWrap: { gap: TILE_GAP, marginBottom: TILE_GAP },
  loaderBox: { paddingVertical: Space.xl * 2, alignItems: 'center' },
  footerLoader: { paddingVertical: Space.lg, alignItems: 'center' },
  noMatch: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.md,
    textAlign: 'center',
    paddingVertical: Space.xl * 2,
  },
  toastWrap: {
    position: 'absolute',
    left: Space.lg,
    right: Space.lg,
    bottom: Space.lg,
  },
});
