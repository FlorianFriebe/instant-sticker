import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { WaStickerBridge } from '../../native/waSticker';
import type {
  GalleryFilter,
  GalleryMediaItem,
  LoadedMedia,
} from '../../types';
import { PAGE_SIZE } from './galleryLayout';
import { type DateChoice, rangeOf, sameChoice } from './galleryDates';
import { logHandledError } from '../../native/crashLog';

/** A permission answer faster than this means Android showed no dialog. */
const NO_DIALOG_MS = 400;

interface UseGalleryArgs {
  onSelectMedia: (media: LoadedMedia) => void;
  onRefreshInbox: () => Promise<void>;
}

/** Paged device gallery with filter, sort, permission state and manual refresh. */
export function useGallery({ onSelectMedia, onRefreshInbox }: UseGalleryArgs) {
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [sortAsc, setSortAsc] = useState(false);
  /** "Zeitraum": which dates the grid shows. */
  const [dateChoice, setDateChoice] = useState<DateChoice>({ kind: 'all' });
  const [items, setItems] = useState<GalleryMediaItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const loadPage = useCallback(
    async (nextFilter: GalleryFilter, nextSortAsc: boolean, offset: number, choice: DateChoice) => {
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
          offset,
          rangeOf(choice, new Date())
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
      } catch (e) {
        // Transient query issues: keep what is shown, but note it for the report.
        logHandledError('Galerie laden', e);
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
          0,
          rangeOf(dateChoice, new Date())
        );
        if (cancelled) return;
        setItems(page.items);
        setHasMore(page.hasMore);
      } catch (e) {
        // Transient query issues: keep what is shown, but note it for the report.
        logHandledError('Galerie laden', e);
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
  }, [filter, sortAsc, dateChoice]);

  /**
   * Asks again; when Android answers at once (no dialog after "Nicht mehr fragen"),
   * opens the app settings so the user can allow access there.
   */
  const retryPermission = async () => {
    const asked = Date.now();
    const granted = await WaStickerBridge.requestMediaPermissions().catch(() => false);
    if (granted) {
      setLoading(true);
      await loadPage(filter, sortAsc, 0, dateChoice);
    } else if (Date.now() - asked < NO_DIALOG_MS) {
      Linking.openSettings().catch(() => {});
    }
  };

  const handleManualRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([loadPage(filter, sortAsc, 0, dateChoice), onRefreshInbox()]);
      setToastMsg('Galerie & Aufnahmen aktualisiert');
      setTimeout(() => setToastMsg(null), 2000);
    } finally {
      setRefreshing(false);
    }
  };

  const handleEndReached = () => {
    if (!hasMore || loading || loadingMore) return;
    setLoadingMore(true);
    loadPage(filter, sortAsc, items.length, dateChoice);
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

  const selectFilter = (next: GalleryFilter) => {
    setLoading(true);
    setFilter(next);
  };

  const selectDate = (next: DateChoice) => {
    if (sameChoice(next, dateChoice)) return;
    setLoading(true);
    setDateChoice(next);
  };

  const toggleSort = () => {
    setLoading(true);
    setSortAsc((prev) => !prev);
  };

  return {
    filter,
    selectFilter,
    sortAsc,
    toggleSort,
    dateChoice,
    selectDate,
    items,
    loading,
    loadingMore,
    refreshing,
    toastMsg,
    permissionDenied,
    retryPermission,
    handleManualRefresh,
    handleEndReached,
    handleTapGalleryItem,
  };
}
