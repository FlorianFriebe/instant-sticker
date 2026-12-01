import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ArrowDown,
  ArrowUp,
  ArrowsClockwise,
  Broadcast,
  CheckCircle,
  FolderOpen,
  Heart,
  Image as ImageIcon,
  SlidersHorizontal,
  Tray,
  X,
} from 'phosphor-react-native';
import { WaStickerBridge } from '../native/waSticker';
import { Colors, Radii, Space, FontSize, FontWeight } from '../theme';
import type {
  GalleryFilter,
  GalleryMediaItem,
  LoadedMedia,
} from '../types';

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

const FILTERS: { id: GalleryFilter; label: string }[] = [
  { id: 'all', label: 'Alle' },
  { id: 'screenshots', label: 'Screenshots' },
  { id: 'animated', label: 'Videos & GIFs' },
  { id: 'favorites', label: 'Favoriten' },
];

const PAGE_SIZE = 48;
const SCREEN_W = Dimensions.get('window').width;
const TILE_GAP = 2;
const TILE_SIZE = Math.floor((SCREEN_W - Space.lg * 2 - TILE_GAP * 2) / 3);

function formatDuration(ms: number): string {
  const totalSec = Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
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
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [sortAsc, setSortAsc] = useState(false);
  const [items, setItems] = useState<GalleryMediaItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const loadPage = useCallback(
    async (nextFilter: GalleryFilter, nextSortAsc: boolean, offset: number) => {
      try {
        const granted = await WaStickerBridge.requestMediaPermissions();
        if (!granted) {
          setPermissionDenied(true);
          setLoading(false);
          return;
        }
        setPermissionDenied(false);
        const page = await WaStickerBridge.getGalleryMediaPage(
          nextFilter,
          nextSortAsc,
          PAGE_SIZE,
          offset
        );
        if (offset === 0) {
          setItems(page.items);
        } else {
          setItems((prev) => {
            const seen = new Set(prev.map((x) => x.id));
            const merged = [...prev];
            for (const item of page.items) {
              if (!seen.has(item.id)) merged.push(item);
            }
            return merged;
          });
        }
        setHasMore(page.hasMore);
      } catch {
        // ignore transient query issues
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const granted = await WaStickerBridge.requestMediaPermissions();
        if (cancelled) return;
        if (!granted) {
          setPermissionDenied(true);
          setLoading(false);
          return;
        }
        setPermissionDenied(false);
        const page = await WaStickerBridge.getGalleryMediaPage(
          filter,
          sortAsc,
          PAGE_SIZE,
          0
        );
        if (cancelled) return;
        setItems(page.items);
        setHasMore(page.hasMore);
      } catch {
        // ignore transient query issues
      } finally {
        if (!cancelled) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [filter, sortAsc]);

  const handleManualRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([loadPage(filter, sortAsc, 0), onRefreshInbox()]);
      setToastMsg('Galerie & Aufnahmen aktualisiert');
      setTimeout(() => setToastMsg(null), 2000);
    } finally {
      setRefreshing(false);
    }
  };

  const handleEndReached = () => {
    if (!hasMore || loading || loadingMore) return;
    setLoadingMore(true);
    loadPage(filter, sortAsc, items.length);
  };

  const handleTapGalleryItem = async (item: GalleryMediaItem) => {
    try {
      const inspected = await WaStickerBridge.inspectMedia(item.uri);
      onSelectMedia(inspected);
    } catch {
      onSelectMedia({
        uri: item.uri,
        kind: item.kind,
        width: item.width || 1080,
        height: item.height || 1080,
        durationMs: item.durationMs,
        mimeType: item.mimeType,
        displayName: item.displayName,
      });
    }
  };

  const listHeader = (
    <View style={styles.headerContent}>
      {/* Compact Figma-Clean Quick Action Cards */}
      <View style={styles.quickRow}>
        <Pressable
          onPress={onToggleWatcher}
          style={({ pressed }) => [
            styles.primaryActionCard,
            watcherRunning && styles.primaryActionCardActive,
            pressed && { opacity: 0.88 },
          ]}
        >
          <View
            style={[
              styles.primaryIconBadge,
              !watcherRunning && styles.primaryIconBadgeOff,
            ]}
          >
            <Broadcast
              size={17}
              color={watcherRunning ? Colors.accentOn : Colors.textSecondary}
              weight={watcherRunning ? 'fill' : 'regular'}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.primaryActionTitle}>
              {watcherRunning ? 'Sticker-Fang · Aktiv' : 'Sticker-Fang'}
            </Text>
            <Text style={styles.primaryActionSub} numberOfLines={1}>
              {watcherRunning
                ? 'Erkennt Screenshots & Aufnahmen'
                : 'Tippen — fängt native Screenshots'}
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={onOpenSystemPicker}
          style={({ pressed }) => [
            styles.secondaryActionCard,
            pressed && { opacity: 0.85 },
          ]}
        >
          <FolderOpen size={17} color={Colors.textSecondary} weight="regular" />
          <Text style={styles.secondaryActionText}>Dateien</Text>
        </Pressable>
      </View>

      {/* Sammel-Modus Inbox (only shown when items exist) */}
      {capturedInbox.length > 0 && (
        <View style={styles.inboxSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Aufnahmen ({capturedInbox.length})
            </Text>
            <Pressable onPress={onClearInbox}>
              <Text style={styles.clearLink}>Alle leeren</Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.inboxRow}
          >
            {capturedInbox.map((cap) => (
              <Pressable
                key={cap.uri}
                onPress={() => onSelectMedia(cap)}
                style={styles.inboxTile}
              >
                <Image
                  source={{ uri: cap.uri }}
                  style={styles.inboxImg}
                  resizeMode="cover"
                />
                {cap.kind !== 'static' && (
                  <View style={styles.miniTypePill}>
                    <Text style={styles.miniTypeText}>
                      {cap.kind === 'gif'
                        ? 'GIF'
                        : formatDuration(cap.durationMs)}
                    </Text>
                  </View>
                )}
                <Pressable
                  onPress={() => onRemoveInboxItem(cap.uri)}
                  style={styles.inboxDelBtn}
                >
                  <X size={11} color={Colors.white} weight="bold" />
                </Pressable>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Filter + Sort Bar */}
      <View style={styles.filterBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterChips}
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => {
                  setLoading(true);
                  setFilter(f.id);
                }}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Pressable
          onPress={() => {
            setLoading(true);
            setSortAsc((prev) => !prev);
          }}
          style={styles.sortBtn}
        >
          {sortAsc ? (
            <ArrowUp size={13} color={Colors.textSecondary} weight="regular" />
          ) : (
            <ArrowDown size={13} color={Colors.textSecondary} weight="regular" />
          )}
          <Text style={styles.sortBtnText}>
            {sortAsc ? 'Älteste' : 'Neueste'}
          </Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      {/* Clean Top App Header */}
      <View style={styles.topBar}>
        <Text style={styles.screenTitle}>Erstellen</Text>
        <View style={styles.topRight}>
          <Pressable
            onPress={handleManualRefresh}
            disabled={refreshing}
            style={styles.iconBtn}
          >
            {refreshing ? (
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

      {toastMsg && (
        <View style={styles.toastBanner}>
          <CheckCircle size={15} color={Colors.accent} weight="fill" />
          <Text style={styles.toastText}>{toastMsg}</Text>
        </View>
      )}

      {permissionDenied ? (
        <View style={styles.emptyWrap}>
          {listHeader}
          <View style={styles.emptyBox}>
            <ImageIcon size={28} color={Colors.textMuted} weight="regular" />
            <Text style={styles.emptyTitle}>Galerie-Zugriff benötigt</Text>
            <Text style={styles.emptyDesc}>
              Erlaube den Zugriff auf Fotos & Videos, damit du deine gesamte
              Kamera-Roll direkt hier durchscrollen kannst.
            </Text>
            <Pressable
              onPress={() => loadPage(filter, sortAsc, 0)}
              style={styles.grantBtn}
            >
              <Text style={styles.grantBtnText}>Zugriff erlauben</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          numColumns={3}
          ListHeaderComponent={listHeader}
          contentContainerStyle={styles.gridContent}
          columnWrapperStyle={styles.columnWrap}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.6}
          ListEmptyComponent={
            loading ? (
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
            loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator color={Colors.accent} size="small" />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => handleTapGalleryItem(item)}
              style={({ pressed }) => [
                styles.tile,
                pressed && { opacity: 0.78 },
              ]}
            >
              <Image
                source={{ uri: item.uri }}
                style={styles.tileImg}
                resizeMode="cover"
              />
              {item.isFavorite && (
                <View style={styles.favBadge}>
                  <Heart size={10} color={Colors.white} weight="fill" />
                </View>
              )}
              {item.kind !== 'static' && (
                <View style={styles.durBadge}>
                  <Text style={styles.durText}>
                    {item.kind === 'gif'
                      ? 'GIF'
                      : formatDuration(item.durationMs)}
                  </Text>
                </View>
              )}
            </Pressable>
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
  quickRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  primaryActionCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    padding: Space.md,
  },
  primaryActionCardActive: {
    backgroundColor: Colors.accentSurface,
    borderColor: Colors.accent,
  },
  primaryIconBadge: {
    width: 34,
    height: 34,
    borderRadius: Radii.md,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryIconBadgeOff: {
    backgroundColor: Colors.elevated,
  },
  primaryActionTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  primaryActionSub: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    marginTop: 1,
  },
  secondaryActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  secondaryActionText: {
    color: Colors.textPrimary,
    fontSize: FontSize.body,
    fontWeight: FontWeight.semibold,
  },
  inboxSection: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Space.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Space.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
  },
  clearLink: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  inboxRow: {
    gap: Space.sm,
  },
  inboxTile: {
    width: 72,
    height: 92,
    borderRadius: Radii.md,
    overflow: 'hidden',
    backgroundColor: Colors.elevated,
    position: 'relative',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  inboxImg: {
    width: '100%',
    height: '100%',
  },
  inboxDelBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.overlayStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniTypePill: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    backgroundColor: Colors.overlayStrong,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  miniTypeText: {
    color: Colors.white,
    fontSize: FontSize.micro,
    fontWeight: FontWeight.bold,
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  filterChips: {
    gap: 6,
    paddingRight: Space.xs,
  },
  filterChip: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Space.md,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  filterChipActive: {
    backgroundColor: Colors.accentSurface,
    borderColor: Colors.accent,
  },
  filterChipText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  filterChipTextActive: {
    color: Colors.accent,
    fontWeight: FontWeight.bold,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  sortBtnText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  gridContent: {
    paddingHorizontal: Space.lg,
    paddingBottom: Space.xl,
  },
  columnWrap: {
    gap: TILE_GAP,
    marginBottom: TILE_GAP,
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    backgroundColor: Colors.surface,
    borderRadius: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  tileImg: {
    width: '100%',
    height: '100%',
  },
  favBadge: {
    position: 'absolute',
    top: 5,
    left: 5,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durBadge: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    backgroundColor: Colors.overlayStrong,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  durText: {
    color: Colors.white,
    fontSize: FontSize.tiny,
    fontWeight: FontWeight.bold,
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
