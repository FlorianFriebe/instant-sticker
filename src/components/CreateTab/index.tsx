/** "Erstellen" tab: header, Sticker-Magnet inbox, filter bar and the native Android gallery grid. */
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, StyleSheet, View } from 'react-native';
import { Images } from '../../icons';
import type { WindowRect } from '../../motion/measure';
import { logHandledError } from '../../native/crashLog';
import { WaStickerBridge } from '../../native/waSticker';
import { BackLevels, useBackLayer } from '../../navigation';
import { useTheme } from '../../ThemeContext';
import { FilterControl, Fonts, FontSize, GridLayout, HeaderLayout, Space } from '../../theme';
import type { GalleryFilter, GalleryMediaItem, LoadedMedia } from '../../types';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import { Toast } from '../ui';
import { Text } from '../ui/Text';
import { AnimationOrderSheet } from './AnimationOrderSheet';
import { CaptureInbox } from './CaptureInbox';
import { EmptyState } from './EmptyState';
import { GalleryFilterBar } from './GalleryFilterBar';
import { GalleryFilterSheet } from './GalleryFilterSheet';
import { GalleryGridFallback } from './GalleryGridFallback';
import { HeaderShield } from '../HeaderShield';
import { MAIN_HEADER_HEIGHT, MainHeader } from './MainHeader';
import { isNativeGalleryAvailable, NativeGalleryGrid } from './NativeGalleryGrid';
import { newStickerSources, NewStickerSheet } from './NewStickerSheet';
import { NoAccessCard } from './NoAccessCard';
import { PartialAccessCard } from './PartialAccessCard';
import { type DateChoice, sameChoice } from './galleryDates';
import type { SelectionBarState } from './selectionBarLogic';
import { orderByIds } from './animationOrder';
import { useAnimationOrder } from './useAnimationOrder';
import { useGallery } from './useGallery';
import { usePartialAccess } from './usePartialAccess';
import { useSelectionBarReport } from './useSelectionBarReport';
import { useSlideshow } from './useSlideshow';

const NO_DIALOG_MS = 400;
/** The native grid finds the filter row by this name and scrolls it along with the pictures. */
const GALLERY_HEAD_ID = 'gallery-head';
/** Room above the filter row: the part under the header, then a gap. */
const HEAD_TOP = HeaderLayout.overlap + Space.md;

interface CreateTabProps {
  capturedInbox: LoadedMedia[];
  watcherRunning: boolean;
  /** Mounted under the open editor but not drawn: endless animations rest. */
  unseen?: boolean;
  onSelectMedia: (media: LoadedMedia, origin?: WindowRect | null) => void;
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
  onRemoveInboxItem: (uri: string) => Promise<boolean> | boolean;
  onClearInbox: () => void;
  /** "+" → "Neues Pack": opens the Packs tab with its new-pack sheet. */
  onNewPack: () => void;
  /** Tap on the open "Erstellen" tab: each new time stamp scrolls the gallery to the top. */
  scrollTopRequest?: number | null;
  /** The gallery selection for the bottom nav (it shows the action bar); null = nothing picked. */
  onSelectionBar?: (state: SelectionBarState | null) => void;
}

/** Memoised: App passes stable callbacks, so the tab redraws only when its own data changes. */
export const CreateTab = memo(function CreateTab({
  capturedInbox,
  watcherRunning,
  unseen = false,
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
  onSelectionBar,
}: CreateTabProps) {
  const { colors } = useTheme();
  const useNative = isNativeGalleryAvailable;
  const slideshow = useSlideshow(onSelectMedia);
  const [newOpen, setNewOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Native gallery state (Android); fallback uses `useGallery` below.
  const [nativeFilter, setNativeFilter] = useState<GalleryFilter>('all');
  const [nativeSortAsc, setNativeSortAsc] = useState(false);
  const [nativeDate, setNativeDate] = useState<DateChoice>({ kind: 'all' });
  const [nativePerm, setNativePerm] = useState<'checking' | 'granted' | 'denied'>('checking');
  const [nativeState, setNativeState] = useState({ loading: true, count: 0 });
  const [nativePicked, setNativePicked] = useState<GalleryMediaItem[]>([]);
  const [scrollTopToken, setScrollTopToken] = useState(0);
  const [refreshToken, setRefreshToken] = useState(0);
  /** Height of the filter row (and captures) on top of the native grid, first a guess for the row alone. */
  const [headHeight, setHeadHeight] = useState(HEAD_TOP + FilterControl.touchSize);

  // Non-Android / Jest fallback gallery state.
  const g = useGallery({ onSelectMedia, onRefreshInbox, enabled: !useNative });
  const { fileNameQuery, selectFileNameQuery } = g;
  const [fallbackPicked, setFallbackPicked] = useState<string[] | null>(null);
  const updateFallbackPicked = (ids: string[]) => setFallbackPicked(ids.length > 0 ? ids : null);

  useEffect(() => {
    if (!useNative) return;
    let live = true;
    WaStickerBridge.requestMediaPermissions()
      .then((ok) => live && setNativePerm(ok ? 'granted' : 'denied'))
      .catch(() => live && setNativePerm('denied'));
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setRefreshToken((n) => n + 1);
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, [useNative]);

  useEffect(() => {
    if (useNative && scrollTopRequest !== null) setScrollTopToken((n) => n + 1);
  }, [useNative, scrollTopRequest]);

  const filter = useNative ? nativeFilter : g.filter;
  const sortAsc = useNative ? nativeSortAsc : g.sortAsc;
  const dateChoice = useNative ? nativeDate : g.dateChoice;
  const permissionDenied = useNative ? nativePerm === 'denied' : g.permissionDenied;
  const loading = useNative ? nativePerm === 'checking' || nativeState.loading : g.loading;
  const itemCount = useNative ? nativeState.count : g.items.length;

  const selectFilter = (next: GalleryFilter) => {
    if (useNative) setNativeFilter(next);
    else g.selectFilter(next);
  };
  const selectDate = (next: DateChoice) => {
    if (useNative) {
      if (!sameChoice(next, nativeDate)) setNativeDate(next);
    } else {
      g.selectDate(next);
    }
  };
  const toggleSort = () => {
    if (useNative) setNativeSortAsc((v) => !v);
    else g.toggleSort();
  };

  const retryPermission = async () => {
    if (!useNative) {
      await g.retryPermission();
      return;
    }
    const asked = Date.now();
    const granted = await WaStickerBridge.requestMediaPermissions().catch(() => false);
    if (granted) {
      setNativePerm('granted');
      setRefreshToken((n) => n + 1);
    } else if (Date.now() - asked < NO_DIALOG_MS) {
      Linking.openSettings().catch(() => {});
    }
  };

  const partial = usePartialAccess(useNative ? nativePerm === 'granted' : !g.permissionDenied);

  const openingRef = useRef(false);
  const openMediaItem = useCallback(
    async (item: GalleryMediaItem, origin: WindowRect | null = null) => {
      if (openingRef.current) return;
      openingRef.current = true;
      try {
        const inspected = await WaStickerBridge.inspectMedia(item.uri);
        onSelectMedia(inspected, origin);
      } catch {
        onSelectMedia(
          {
            uri: item.uri,
            kind: item.kind,
            width: item.width || 1080,
            height: item.height || 1080,
            durationMs: item.durationMs,
            mimeType: item.mimeType,
            displayName: item.displayName,
          },
          origin
        );
      } finally {
        openingRef.current = false;
      }
    },
    [onSelectMedia]
  );

  const pickedItems: GalleryMediaItem[] = useNative
    ? nativePicked
    : (fallbackPicked ?? [])
        .map((id) => g.items.find((it) => it.id === id))
        .filter((it): it is GalleryMediaItem => it != null);
  const hasPicked = pickedItems.length > 0;
  const clearPicked = () => {
    if (useNative) setNativePicked([]);
    else setFallbackPicked(null);
  };
  useBackLayer(hasPicked, clearPicked, BackLevels.screen);

  const makeFromPicked = async () => {
    const chosen = [...pickedItems];
    clearPicked();
    const [first, ...rest] = chosen;
    if (!first) return;
    if (rest.length > 0) {
      try {
        await WaStickerBridge.queueInInbox(rest.map((it) => it.uri));
        await onRefreshInbox();
      } catch (e) {
        logHandledError('Auswahl zu den Aufnahmen legen', e);
      }
    }
    await openMediaItem(first);
  };

  // Reordering or removing in the order sheet changes the selection itself, so "Zurück" keeps the chosen order.
  const setPickedOrder = (ids: string[]) => {
    if (useNative) setNativePicked((prev) => orderByIds(prev, ids));
    else updateFallbackPicked(ids);
  };
  // The selection stays until the animation exists: a failure keeps it, so "Animation" can be tried again.
  const order = useAnimationOrder({
    items: pickedItems,
    setOrder: setPickedOrder,
    make: slideshow.make,
    busy: slideshow.making,
    onDone: clearPicked,
  });

  useSelectionBarReport({
    kinds: pickedItems.map((it) => it.kind),
    busy: slideshow.making,
    onCancel: clearPicked,
    onSingle: () => void makeFromPicked(),
    onAnimation: order.show,
    report: onSelectionBar,
  });

  const nothingAtAll = !loading && itemCount === 0 && filter === 'all' && dateChoice.kind === 'all' && !fileNameQuery && capturedInbox.length === 0;

  const headerContent = (
    <>
      {partial.shown && <PartialAccessCard onAllowAll={() => void partial.allowAll()} />}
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
          filter={filter}
          onSelectFilter={selectFilter}
          sortAsc={sortAsc}
          onToggleSort={toggleSort}
          onOpenFilters={() => setFiltersOpen(true)}
          filtersActive={filter !== 'all' || dateChoice.kind !== 'all' || sortAsc || !!fileNameQuery}
        />
      )}
    </>
  );

  return (
    <View style={styles.root} collapsable={false}>
      <HeaderShield height={MAIN_HEADER_HEIGHT} />
      <MainHeader
        watcherRunning={watcherRunning}
        unseen={unseen}
        onToggleWatcher={onToggleWatcher}
        onNewSticker={() => setNewOpen(true)}
        onOpenSettings={onOpenSettings}
      />
      <GalleryFilterSheet
        visible={filtersOpen}
        filter={filter}
        date={dateChoice}
        sortAsc={sortAsc}
        fileNameQuery={fileNameQuery}
        onApply={(nextFilter, date, asc, query) => {
          setFiltersOpen(false);
          selectFilter(nextFilter);
          selectDate(date);
          selectFileNameQuery(query);
          if (asc !== sortAsc) toggleSort();
        }}
        onClose={() => setFiltersOpen(false)}
      />
      <AnimationOrderSheet
        visible={order.open}
        items={pickedItems}
        busy={slideshow.making}
        onChangeOrder={order.changeOrder}
        onRemove={order.remove}
        onClose={order.close}
        onConfirm={() => void order.confirm()}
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

      {permissionDenied ? (
        <View style={styles.content}>
          <View style={styles.headerBlock}>{headerContent}</View>
          <NoAccessCard onAllow={retryPermission} onPickSelection={onOpenSystemPicker} />
        </View>
      ) : useNative ? (
        <View style={styles.gridWrap}>
            <NativeGalleryGrid
              permissionGranted={nativePerm === 'granted'}
              filter={nativeFilter}
              sortAsc={nativeSortAsc}
              dateChoice={nativeDate}
              fileNameQuery={fileNameQuery}
              selectedIds={nativePicked.map((it) => it.id)}
              scrollTopToken={scrollTopToken}
              refreshToken={refreshToken}
              topInset={headHeight}
              coveredTop={HeaderLayout.overlap}
              headId={GALLERY_HEAD_ID}
              onSelectMedia={(item, origin) => void openMediaItem(item, origin)}
              onSelectionChange={setNativePicked}
              onStateChange={setNativeState}
              onRefresh={() => void onRefreshInbox()}
            />
            {!loading && itemCount === 0 ? (
              <View style={[styles.emptyOverlay, { backgroundColor: colors.bg, paddingTop: headHeight }]}>
                {nothingAtAll ? (
                  <EmptyState
                    title="Noch keine Aufnahmen"
                    text="Mach einen Screenshot oder eine Bildschirmaufnahme. Sticker-Magnet legt sie hier ab."
                    actionLabel="Aus Galerie wählen"
                    actionIcon={<Images size={18} color={colors.accentOn} weight="regular" />}
                    onAction={onOpenSystemPicker}
                  />
                ) : (
                  <Text style={[styles.noMatch, { color: colors.textSecondary }]}>
                    Keine passenden Medien gefunden.
                  </Text>
                )}
              </View>
            ) : null}
            {/* Lies on the grid; the grid itself moves it, so it scrolls exactly with the pictures. */}
            <View
              nativeID={GALLERY_HEAD_ID}
              collapsable={false}
              style={[styles.nativeHead, { backgroundColor: colors.bg }]}
              onLayout={(e) => setHeadHeight(e.nativeEvent.layout.height)}
            >
              {headerContent}
            </View>
        </View>
      ) : (
        <GalleryGridFallback
          items={g.items}
          loading={g.loading}
          loadingMore={g.loadingMore}
          refreshing={g.refreshing}
          nothingAtAll={nothingAtAll}
          picked={fallbackPicked}
          onChangePicked={updateFallbackPicked}
          onTapItem={(item, origin) => void openMediaItem(item, origin)}
          onEndReached={g.handleEndReached}
          onRefresh={() => void g.handleManualRefresh()}
          onOpenSystemPicker={onOpenSystemPicker}
          listHeader={headerContent}
          scrollTopRequest={scrollTopRequest}
        />
      )}

      {!hasPicked && slideshow.making ? (
        <View style={styles.toastWrap} pointerEvents="none">
          <Toast tone="info" message="Animation wird aus den Fotos gebaut …" />
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: Space.lg,
    paddingTop: Space.md,
    paddingBottom: BOTTOM_NAV_SPACE + Space.md,
  },
  headerBlock: { gap: Space.md, paddingBottom: Space.md },
  nativeHead: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    gap: Space.md,
    paddingHorizontal: GridLayout.edgeInset,
    paddingTop: HEAD_TOP,
  },
  // Starts under the header, whose round corners cut the pictures off.
  gridWrap: { flex: 1, marginTop: -HeaderLayout.overlap },
  emptyOverlay: {
    ...StyleSheet.absoluteFill,
    paddingHorizontal: Space.lg,
    paddingBottom: BOTTOM_NAV_SPACE + Space.md,
  },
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
    bottom: BOTTOM_NAV_SPACE + Space.sm,
    alignItems: 'center',
  },
});
