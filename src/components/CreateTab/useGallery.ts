import { useCallback, useEffect, useRef, useState } from 'react';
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
  /** When false (Android native gallery), skips duplicate JS MediaStore queries. */
  enabled?: boolean;
}

/** Paged device gallery with filter, sort, permission state and manual refresh. */
export function useGallery({ onSelectMedia, onRefreshInbox, enabled = true }: UseGalleryArgs) {
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [sortAsc, setSortAsc] = useState(false);
  const [fileNameQuery, setFileNameQuery] = useState('');
  /** "Zeitraum": which dates the grid shows. */
  const [dateChoice, setDateChoice] = useState<DateChoice>({ kind: 'all' });
  const [items, setItems] = useState<GalleryMediaItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(enabled);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  /** Increments on every filter/sort/date change or manual refresh so stale pages are ignored. */
  const requestGen = useRef(0);

  const loadPage = useCallback(
    async (nextFilter: GalleryFilter, nextSortAsc: boolean, offset: number, choice: DateChoice, gen: number) => {
      try {
        const granted = await WaStickerBridge.requestMediaPermissions();
        if (gen !== requestGen.current) return;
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
          rangeOf(choice, new Date()),
          fileNameQuery
        );
        if (gen !== requestGen.current) return;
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
        if (gen !== requestGen.current) return;
        // Transient query issues: keep what is shown, but note it for the report.
        logHandledError('Galerie laden', e);
      } finally {
        if (gen === requestGen.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [fileNameQuery]
  );

  useEffect(() => {
    if (!enabled) return;
    const gen = ++requestGen.current;
    let cancelled = false;
    (async () => {
      try {
        const granted = await WaStickerBridge.requestMediaPermissions();
        if (cancelled || gen !== requestGen.current) return;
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
          rangeOf(dateChoice, new Date()),
          fileNameQuery
        );
        if (cancelled || gen !== requestGen.current) return;
        setItems(page.items);
        setHasMore(page.hasMore);
      } catch (e) {
        if (cancelled || gen !== requestGen.current) return;
        // Transient query issues: keep what is shown, but note it for the report.
        logHandledError('Galerie laden', e);
      } finally {
        if (!cancelled && gen === requestGen.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled, filter, sortAsc, dateChoice, fileNameQuery]);

  /**
   * Asks again; when Android answers at once (no dialog after "Nicht mehr fragen"),
   * opens the app settings so the user can allow access there.
   */
  const retryPermission = async () => {
    const asked = Date.now();
    const granted = await WaStickerBridge.requestMediaPermissions().catch(() => false);
    if (granted) {
      const gen = ++requestGen.current;
      setLoading(true);
      await loadPage(filter, sortAsc, 0, dateChoice, gen);
    } else if (Date.now() - asked < NO_DIALOG_MS) {
      Linking.openSettings().catch(() => {});
    }
  };

  const handleManualRefresh = async () => {
    if (refreshing) return;
    const gen = ++requestGen.current;
    setRefreshing(true);
    try {
      // The pull-down spinner is the only feedback: no text when it is done.
      await Promise.all([loadPage(filter, sortAsc, 0, dateChoice, gen), onRefreshInbox()]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleEndReached = () => {
    if (!hasMore || loading || loadingMore) return;
    const gen = requestGen.current;
    setLoadingMore(true);
    void loadPage(filter, sortAsc, items.length, dateChoice, gen);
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
    if (next === filter) return;
    setLoading(true);
    setLoadingMore(false);
    setFilter(next);
  };

  const selectDate = (next: DateChoice) => {
    if (sameChoice(next, dateChoice)) return;
    setLoading(true);
    setLoadingMore(false);
    setDateChoice(next);
  };

  const selectFileNameQuery = (next: string) => {
    if (next === fileNameQuery) return;
    if (enabled) {
      setLoading(true);
      setLoadingMore(false);
    }
    setFileNameQuery(next);
  };

  const toggleSort = () => {
    setLoading(true);
    setLoadingMore(false);
    setSortAsc((prev) => !prev);
  };

  return {
    filter,
    selectFilter,
    sortAsc,
    toggleSort,
    dateChoice,
    selectDate,
    fileNameQuery,
    selectFileNameQuery,
    items,
    loading,
    loadingMore,
    refreshing,
    permissionDenied,
    retryPermission,
    handleManualRefresh,
    handleEndReached,
    handleTapGalleryItem,
  };
}
