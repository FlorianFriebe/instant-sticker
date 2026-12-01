import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ArrowsClockwise,
  CheckCircle,
  Image as ImageIcon,
  SlidersHorizontal,
  Tray,
} from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';
import type { LoadedMedia } from '../../types';
import { CaptureInbox } from './CaptureInbox';
import { GalleryFilterBar } from './GalleryFilterBar';
import { GalleryTile } from './GalleryTile';
import { QuickActions } from './QuickActions';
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
  const g = useGallery({ onSelectMedia, onRefreshInbox });

  const listHeader = (
    <View style={styles.headerContent}>
      <QuickActions
        watcherRunning={watcherRunning}
        onToggleWatcher={onToggleWatcher}
        onOpenSystemPicker={onOpenSystemPicker}
      />

      {/* Sammel-Modus Inbox (only shown when items exist) */}
      {capturedInbox.length > 0 && (
        <CaptureInbox
          items={capturedInbox}
          onSelectMedia={onSelectMedia}
          onRemoveItem={onRemoveInboxItem}
          onClear={onClearInbox}
        />
      )}

      <GalleryFilterBar
        filter={g.filter}
        onSelectFilter={g.selectFilter}
        sortAsc={g.sortAsc}
        onToggleSort={g.toggleSort}
      />
    </View>
  );

  return (
    <View style={styles.root}>
      {/* Clean Top App Header */}
      <View style={styles.topBar}>
        <Text style={styles.screenTitle}>Erstellen</Text>
        <View style={styles.topRight}>
          <Pressable
            onPress={g.handleManualRefresh}
            disabled={g.refreshing}
            style={styles.iconBtn}
          >
            {g.refreshing ? (
              <ActivityIndicator size="small" color={Colors.accent} />
            ) : (
              <ArrowsClockwise
                size={18}
                color={Colors.textSecondary}
                weight="regular"
              />
            )}
          </Pressable>
          <Pressable onPress={onOpenSettings} style={styles.iconBtn}>
            <SlidersHorizontal
              size={18}
              color={Colors.textSecondary}
              weight="regular"
            />
          </Pressable>
        </View>
      </View>

      {g.toastMsg && (
        <View style={styles.toastBanner}>
          <CheckCircle size={15} color={Colors.accent} weight="fill" />
          <Text style={styles.toastText}>{g.toastMsg}</Text>
        </View>
      )}

      {g.permissionDenied ? (
        <View style={styles.emptyWrap}>
          {listHeader}
          <View style={styles.emptyBox}>
            <ImageIcon size={28} color={Colors.textMuted} weight="regular" />
            <Text style={styles.emptyTitle}>Galerie-Zugriff benötigt</Text>
            <Text style={styles.emptyDesc}>
              Erlaube den Zugriff auf Fotos & Videos, damit du deine gesamte
              Kamera-Roll direkt hier durchscrollen kannst.
            </Text>
            <Pressable onPress={g.retryPermission} style={styles.grantBtn}>
              <Text style={styles.grantBtnText}>Zugriff erlauben</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <FlatList
          data={g.items}
          keyExtractor={(item) => item.id}
          numColumns={3}
          ListHeaderComponent={listHeader}
          contentContainerStyle={styles.gridContent}
          columnWrapperStyle={styles.columnWrap}
          onEndReached={g.handleEndReached}
          onEndReachedThreshold={0.6}
          ListEmptyComponent={
            g.loading ? (
              <View style={styles.loaderBox}>
                <ActivityIndicator color={Colors.accent} />
              </View>
            ) : (
              <View style={styles.emptyBox}>
                <Tray size={24} color={Colors.textMuted} weight="regular" />
                <Text style={styles.emptyDesc}>
                  Keine Medien für diesen Filter gefunden.
                </Text>
              </View>
            )
          }
          ListFooterComponent={
            g.loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator color={Colors.accent} size="small" />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => (
            <GalleryTile
              item={item}
              onPress={() => g.handleTapGalleryItem(item)}
            />
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.lg,
    paddingTop: Space.sm,
    paddingBottom: Space.md,
  },
  screenTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.display,
    fontWeight: FontWeight.bold,
    letterSpacing: -0.3,
  },
  topRight: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerContent: {
    gap: Space.md,
    marginBottom: Space.md,
  },
  gridContent: {
    paddingHorizontal: Space.lg,
    paddingBottom: Space.xl,
  },
  columnWrap: {
    gap: TILE_GAP,
    marginBottom: TILE_GAP,
  },
  emptyWrap: {
    flex: 1,
    paddingHorizontal: Space.lg,
  },
  emptyBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Space.xl,
    alignItems: 'center',
    gap: Space.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: Space.md,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  emptyDesc: {
    color: Colors.textSecondary,
    fontSize: FontSize.body,
    textAlign: 'center',
    lineHeight: 18,
  },
  grantBtn: {
    marginTop: Space.xs,
    backgroundColor: Colors.accent,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radii.md,
  },
  grantBtnText: {
    color: Colors.accentOn,
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
  },
  loaderBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  footerLoader: {
    paddingVertical: Space.lg,
    alignItems: 'center',
  },
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginHorizontal: Space.lg,
    marginBottom: Space.sm,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radii.md,
    backgroundColor: Colors.accentSurface,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  toastText: {
    color: Colors.accent,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
});
