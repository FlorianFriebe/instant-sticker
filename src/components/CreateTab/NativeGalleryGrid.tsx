/** Typed React Native wrapper around the native Android RecyclerView gallery grid (NativeGalleryGridView). */
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Platform,
  requireNativeComponent,
  StyleSheet,
  useWindowDimensions,
  type NativeSyntheticEvent,
  type ViewProps,
} from 'react-native';
import { isValidRect, type WindowRect } from '../../motion/measure';
import { isHapticsEnabled } from '../../motion/haptics';
import { WaStickerBridge } from '../../native/waSticker';
import { useTheme } from '../../ThemeContext';
import { FilterControl } from '../../theme';
import type { GalleryFilter, GalleryMediaItem } from '../../types';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import { getCachedColumns, setCachedColumns } from './galleryColumnsStore';
import { type DateChoice, rangeOf } from './galleryDates';
import { WIDE_WINDOW, columnsForTile, galleryGridFor, parseColumns, tileSizeFor } from './galleryLayout';

interface NativeQueryProp {
  filter: GalleryFilter;
  sortAsc: boolean;
  fromSec: number;
  toSec: number;
  fileNameQuery: string;
}

interface NativeGridSpecProp {
  columns: number;
  min: number;
  max: number;
}

interface NativeThemeColorsProp {
  bg: string;
  thumb: string;
  accent: string;
  accentOn: string;
  glass: string;
  glassBorder: string;
  textPrimary: string;
  mediaBadge: string;
  mediaBadgeText: string;
  card: string;
}

type NativeSelectMediaEvent = GalleryMediaItem & { origin?: WindowRect | null };

interface NativeGalleryGridViewProps extends ViewProps {
  permissionGranted: boolean;
  query: NativeQueryProp;
  gridSpec: NativeGridSpecProp;
  selectedIds: string[];
  bottomInset: number;
  topInset: number;
  coveredTop: number;
  headPinned: number;
  headId: string;
  themeColors: NativeThemeColorsProp;
  hapticsEnabled: boolean;
  scrollTopToken: number;
  refreshToken: number;
  onSelectMedia?: (event: NativeSyntheticEvent<NativeSelectMediaEvent>) => void;
  onSelectionChange?: (event: NativeSyntheticEvent<{ items: GalleryMediaItem[] }>) => void;
  onColumnsChange?: (event: NativeSyntheticEvent<{ columns: number }>) => void;
  onGalleryState?: (event: NativeSyntheticEvent<{ loading: boolean; count: number }>) => void;
  onGalleryRefresh?: (event: NativeSyntheticEvent<Record<string, never>>) => void;
}

const NativeGalleryView =
  Platform.OS === 'android' ? requireNativeComponent<NativeGalleryGridViewProps>('NativeGalleryGridView') : null;

/** True on Android where the 100% native RecyclerView gallery component is registered. */
export const isNativeGalleryAvailable = NativeGalleryView !== null;

export interface NativeGalleryGridProps {
  permissionGranted: boolean;
  filter: GalleryFilter;
  sortAsc: boolean;
  dateChoice: DateChoice;
  fileNameQuery: string;
  selectedIds: string[];
  scrollTopToken: number;
  refreshToken: number;
  /** Height of the filter row that lies on the grid (dp); the pictures start below it. */
  topInset: number;
  /** Part of the grid that lies under the header (dp). */
  coveredTop: number;
  /** `nativeID` of the filter row: the grid moves it along while scrolling and holds it while zooming. */
  headId: string;
  onSelectMedia: (item: GalleryMediaItem, origin: WindowRect | null) => void;
  onSelectionChange: (items: GalleryMediaItem[]) => void;
  onStateChange: (state: { loading: boolean; count: number }) => void;
  onRefresh: () => void;
}

/** Native Android gallery grid with persisted column count, RAM thumbnails, focal zoom and drag-select. */
export function NativeGalleryGrid({
  permissionGranted,
  filter,
  sortAsc,
  dateChoice,
  fileNameQuery,
  selectedIds,
  scrollTopToken,
  refreshToken,
  topInset,
  coveredTop,
  headId,
  onSelectMedia,
  onSelectionChange,
  onStateChange,
  onRefresh,
}: NativeGalleryGridProps) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const grid = galleryGridFor(width, height);
  const [overrides, setOverrides] = useState<Record<string, number>>({});

  // Sync persisted column count whenever window shape changes (e.g. tablet rotation).
  const { key, min, max, initial } = grid;
  const cached = getCachedColumns(key);
  const columns = overrides[key] ?? cached ?? initial;

  useEffect(() => {
    if (cached !== undefined) return;
    let live = true;
    WaStickerBridge.getAppValue(key)
      .then((raw) => {
        if (!live) return;
        const parsed = parseColumns(raw, { min, max, initial });
        setCachedColumns(key, parsed);
        setOverrides((prev) => (prev[key] === parsed ? prev : { ...prev, [key]: parsed }));
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [key, min, max, initial, cached]);

  const handleColumnsChange = useCallback(
    (e: NativeSyntheticEvent<{ columns: number }>) => {
      const next = e.nativeEvent.columns;
      setCachedColumns(key, next);
      setOverrides((prev) => (prev[key] === next ? prev : { ...prev, [key]: next }));
      WaStickerBridge.setAppValue(key, String(next)).catch(() => undefined);
      if (width >= WIDE_WINDOW && height >= WIDE_WINDOW) {
        const other = galleryGridFor(height, width);
        const n = columnsForTile(tileSizeFor(next, width), other.width, other.min, other.max);
        setCachedColumns(other.key, n);
        setOverrides((prev) => (prev[other.key] === n ? prev : { ...prev, [other.key]: n }));
        WaStickerBridge.setAppValue(other.key, String(n)).catch(() => undefined);
      }
    },
    [key, width, height]
  );

  const query = useMemo<NativeQueryProp>(() => {
    const range = rangeOf(dateChoice, new Date());
    return { filter, sortAsc, fileNameQuery, fromSec: range?.fromSec ?? 0, toSec: range?.toSec ?? 0 };
  }, [filter, sortAsc, dateChoice, fileNameQuery]);

  const gridSpec = useMemo<NativeGridSpecProp>(
    () => ({ columns, min: grid.min, max: grid.max }),
    [columns, grid.min, grid.max]
  );

  const themeColors = useMemo<NativeThemeColorsProp>(
    () => ({
      bg: colors.bg,
      thumb: colors.thumb,
      accent: colors.accent,
      accentOn: colors.accentOn,
      glass: colors.glass,
      glassBorder: colors.glassBorder,
      textPrimary: colors.textPrimary,
      mediaBadge: colors.mediaBadge,
      mediaBadgeText: colors.mediaBadgeText,
      card: colors.card,
    }),
    [colors]
  );

  if (!NativeGalleryView) return null;

  return (
    <NativeGalleryView
      style={styles.grid}
      permissionGranted={permissionGranted}
      query={query}
      gridSpec={gridSpec}
      selectedIds={selectedIds}
      bottomInset={BOTTOM_NAV_SPACE}
      topInset={topInset}
      coveredTop={coveredTop}
      headPinned={FilterControl.touchSize}
      headId={headId}
      themeColors={themeColors}
      hapticsEnabled={isHapticsEnabled()}
      scrollTopToken={scrollTopToken}
      refreshToken={refreshToken}
      onSelectMedia={(e) => {
        const { origin, ...item } = e.nativeEvent;
        onSelectMedia(item, isValidRect(origin) ? origin : null);
      }}
      onSelectionChange={(e) => onSelectionChange(e.nativeEvent.items ?? [])}
      onColumnsChange={handleColumnsChange}
      onGalleryState={(e) => onStateChange(e.nativeEvent)}
      onGalleryRefresh={onRefresh}
    />
  );
}

const styles = StyleSheet.create({
  grid: { flex: 1 },
});
