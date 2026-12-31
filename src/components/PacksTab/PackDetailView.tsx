/** One pack: sticker grid, selection, WhatsApp update, share and the actions on stickers. */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, type ScrollViewInstance, StyleSheet, View, useWindowDimensions } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../ui/Text';
import { CaretLeft, Check, CheckSquare, Pause, PencilSimple, Play, ShareNetwork, Stack } from '../../icons';
import { AnimatedCount, IconSwap, measureRect, type ViewHandle } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, GridLayout, Space } from '../../theme';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import { type BottomBarOverlay, NAV_BAR_BOTTOM } from '../navMetrics';
import type { ArrivingSticker } from '../../app/usePackArrival';
import type { LoadedMedia, StickerItemInfo, StickerPackInfo } from '../../types';
import { GalleryScrubber } from '../CreateTab/GalleryScrubber';
import { useArrivalScroll } from './useArrivalScroll';
import { usePackScrubber } from './usePackScrubber';
import { GalleryPickerSheet } from '../CreateTab/GalleryPickerSheet';
import { Card, GlassButton, Toast } from '../ui';
import { PageModal } from '../ui/PageModal';
import { formatKb } from './format';
import { PackDetailHero } from './PackDetailHero';
import { PackInfoColumn } from './PackInfoColumn';
import { PackEditView } from './PackEditView';
import { PackDetailOverlays } from './PackDetailOverlays';
import { StickerActionBar } from './StickerActionBar';
import { StickerGrid } from './StickerGrid';
import { undoOverlay } from './UndoBar';
import { sharedStyles } from './sharedStyles';
import type { PacksTabState } from './usePacksTab';
import { usePackGridFit } from './usePackGridFit';
import { usePackPinch } from './usePackPinch';
import { usePackPlayAnimated } from './usePackPlayAnimated';
import { PackMoveLayer } from './PackMoveLayer';
import { usePackMove } from './usePackMove';
import { useStickerActions } from './useStickerActions';
import { useStickerDragSelect } from './useStickerDragSelect';
import { useStickerDragWindow } from './useStickerDragOut';

/** Space kept free below the grid so the floating action bar does not cover stickers. */
const ACTION_BAR_SPACE = 96;
/** WhatsApp allows at most 30 stickers per pack. */
const MAX_STICKERS = 30;

interface PackDetailViewProps {
  pack: StickerPackInfo;
  packs: StickerPackInfo[];
  onRefresh: () => Promise<void> | void;
  state: PacksTabState;
  /** See PacksTab: the page is being prepared under the finished sticker. */
  arriving?: ArrivingSticker;
  onActivatePack: (packIdentifier: string) => void;
  /** "Dateien": Android's picker, then the editor with this pack as the target. */
  onNewSticker: (packIdentifier: string) => void;
  /** Opens the editor with media from the in-app gallery, this pack as the target. */
  onStartSticker: (packIdentifier: string, media: LoadedMedia) => void;
  /** Opens a sticker of this pack again in the editor ("Bearbeiten"). */
  onAdjustSticker: (packIdentifier: string, sticker: StickerItemInfo, sound?: boolean) => void;
  /** Tablet across (P2): info column on the left, the grid on the right. */
  infoColumn?: boolean;
  onActionBar?: (bar: BottomBarOverlay | null) => void;
  onTrayVisible?: (visible: boolean) => void;
}

export const PackDetailView: React.FC<PackDetailViewProps> = ({
  pack,
  packs,
  onRefresh,
  state,
  arriving,
  onActivatePack,
  onNewSticker,
  onAdjustSticker,
  onStartSticker,
  infoColumn = false,
  onActionBar,
  onTrayVisible,
}) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();
  const [picking, setPicking] = useState(false);
  // "Sortieren": the pack tray takes the action bar's place until "Fertig" or the selection ends.
  const [trayOpen, setTrayOpen] = useState(false);
  const [playChoice, setPlayChoice] = usePackPlayAnimated();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const scrubberTop = infoColumn ? 0 : headerHeight > 0 ? headerHeight + Space.md : 0;
  const scrubber = usePackScrubber(scrollRef, scrubberTop);
  const paneRef = useRef<ViewHandle>(null);
  const onOriginRef = useRef<(origin: { x: number; y: number }) => void>(() => {});
  const measurePane = useCallback(() => {
    measureRect(paneRef.current, (r) => {
      if (r) onOriginRef.current({ x: r.x, y: r.y });
    });
  }, []);
  const gridFit = usePackGridFit();
  // Phones: pinch the grid for bigger or smaller stickers (tablets fit the whole pack).
  const zoom = usePackPinch(gridFit.fit == null);
  const actions = useStickerActions({
    pack,
    onRefresh,
    onSetTrayIcon: state.setTrayIcon,
    onAdjustSticker,
    onDone: () => {
      state.exitSelection();
      state.setViewing(null);
    },
  });
  const { multiSelectMode, selectedFileNames } = state;
  const pending =
    state.pendingDelete?.packId === pack.identifier ? state.pendingDelete : null;
  const realStickers = pack.stickers.filter(
    (s) => !s.isPlaceholder && !state.deletedFileNames(pack.identifier).includes(s.fileName)
  );
  // "+ Neu" stays while stickers are picked, so the grid does not jump.
  const canAddSticker = realStickers.length < MAX_STICKERS;
  if (trayOpen && !multiSelectMode) setTrayOpen(false);
  const showTray = multiSelectMode && trayOpen;
  const multiWindow = useStickerDragWindow();
  const dragOutside = multiWindow && !multiSelectMode;

  const move = usePackMove({
    pack,
    packs,
    stickers: realStickers,
    selected: state.selectedFileNames,
    fit: gridFit.fit,
    columns: zoom.columns,
    leading: canAddSticker ? 1 : 0,
    enabled: showTray,
    trayOn: showTray,
    onRefresh,
    toast: actions.share.toast,
    onLift: state.longPressSticker,
    onDone: state.exitSelection,
    onMeasureOrigin: measurePane,
  });
  useEffect(() => {
    onOriginRef.current = move.drag.onLayerOrigin;
  }, [move.drag.onLayerOrigin]);
  useEffect(() => {
    measurePane();
  }, [infoColumn, winW, winH, measurePane]);

  const dragSelect = useStickerDragSelect({
    enabled: !showTray && !dragOutside,
    fileNames: realStickers.map((s) => s.fileName),
    selected: selectedFileNames,
    onChange: state.setSelection,
    columns: gridFit.fit?.columns ?? zoom.columns,
    tile: move.tile,
    gap: GridLayout.gap,
    leading: canAddSticker ? 1 : 0,
    listRef: scrollRef,
  });
  // While dragging, the grid shows the order the sticker would land in.
  const preview = move.drag.preview;
  const shownStickers = preview
    ? preview.map((f) => realStickers.find((s) => s.fileName === f)).filter((s): s is StickerItemInfo => s != null)
    : realStickers;

  // Pause GIF playback automatically while sorting/dragging so movement stays silky smooth.
  const userPlays = playChoice === 'on';
  const playAnimated = pack.animated && userPlays && !arriving && !showTray && move.drag.drag == null;
  useArrivalScroll({
    arriving: arriving !== undefined,
    ready: scrubber.maxScroll > 0 && (infoColumn || headerHeight > 0),
    index: realStickers.findIndex((s) => s.fileName === arriving?.fileName) + (canAddSticker ? 1 : 0),
    columns: gridFit.fit?.columns ?? zoom.columns,
    tile: move.tile,
    gap: GridLayout.gap,
    gridTop: scrubberTop,
    viewport: scrubber.height,
    covered: BOTTOM_NAV_SPACE,
    scrollTo: scrubber.onScrollTo,
  });
  const gridWidth = gridFit.fit
    ? gridFit.fit.columns * gridFit.fit.tile + (gridFit.fit.columns - 1) * GridLayout.gap
    : null;
  const barBoxStyle = gridWidth != null ? { width: gridWidth } : styles.barFull;

  const selected = realStickers.filter((s) => selectedFileNames.includes(s.fileName));
  const selectedNames = selected.map((s) => s.fileName);

  useEffect(() => {
    onTrayVisible?.(!state.renaming && showTray);
    return () => onTrayVisible?.(false);
  }, [onTrayVisible, state.renaming, showTray]);

  useEffect(() => {
    if (!onActionBar) return;
    if (state.renaming || !multiSelectMode || showTray || selected.length === 0) {
      const { soundUndo } = actions;
      if (pending) {
        const n = pending.fileNames.length;
        onActionBar(
          undoOverlay(`undo-${pending.startedAt}`, {
            message: n === 1 ? 'Sticker gelöscht' : `${n} Sticker gelöscht`,
            onUndo: state.undoDelete,
            onDismiss: () => void state.finishDelete(),
          })
        );
      } else if (soundUndo) {
        onActionBar(
          undoOverlay(`undo-sound-${soundUndo.startedAt}`, {
            message: 'Ton entfernt',
            onUndo: () => void actions.undoSound(),
            onDismiss: actions.dismissSoundUndo,
          })
        );
      } else {
        onActionBar(null);
      }
      return () => onActionBar(null);
    }
    const single = selected.length === 1;
    onActionBar({
      key: `sticker-actions-${selected.length}`,
      desiredWidth: single ? 420 : 340,
      content: (
        <StickerActionBar
          embedded
          count={selected.length}
          onShare={() => actions.shareStickers(selectedNames)}
          onCopy={() => actions.startCopy(selectedNames)}
          onSort={() => setTrayOpen(true)}
          onEdit={single ? () => selected[0] && actions.adjust(selected[0]) : undefined}
          onDelete={() => state.deleteStickers(pack.identifier, selectedNames)}
        />
      ),
    });
    return () => onActionBar(null);
  }, [onActionBar, state, pack.identifier, multiSelectMode, showTray, selected, selectedNames, actions, pending]);

  const selectionLabel = multiSelectMode
    ? selected.length === 1
      ? `1 ausgewählt · ${formatKb(selected[0]!.sizeBytes)} KB`
      : `${selected.length} ausgewählt`
    : `${realStickers.length} Sticker`;

  const headerButtons = (
    <>
      {pack.animated && realStickers.length > 0 && !multiSelectMode && (
        <GlassButton
          icon={
            <IconSwap iconKey={userPlays ? 'pause' : 'play'} effect="spin">
              {userPlays ? (
                <Pause size={18} color={colors.textPrimary} weight="fill" />
              ) : (
                <Play size={18} color={colors.textPrimary} weight="fill" />
              )}
            </IconSwap>
          }
          onPress={() => setPlayChoice(userPlays ? 'off' : 'on')}
          accessibilityLabel={userPlays ? 'Animationen anhalten' : 'Animationen abspielen'}
          size={44}
        />
      )}
      {realStickers.length > 0 && (
        // "Auswählen" is an icon like the other header buttons; on = dark with a check ("Fertig").
        <GlassButton
          icon={
            <IconSwap iconKey={multiSelectMode ? 'done' : 'select'} effect="spin">
              {multiSelectMode ? (
                <Check size={20} color={colors.inverseText} weight="bold" />
              ) : (
                <CheckSquare size={20} color={colors.textPrimary} weight="regular" />
              )}
            </IconSwap>
          }
          onPress={state.toggleMultiSelectMode}
          accessibilityLabel={multiSelectMode ? 'Auswahl fertig' : 'Sticker auswählen'}
          size={44}
          style={multiSelectMode ? { backgroundColor: colors.inverse } : undefined}
        />
      )}
      {!multiSelectMode && realStickers.length > 0 && (
        <GlassButton
          icon={<ShareNetwork size={18} color={colors.textPrimary} weight="regular" />}
          onPress={() => actions.share.open({ kind: 'pack' })}
          accessibilityLabel="Pack teilen"
          size={44}
        />
      )}
      {!multiSelectMode && (
        <GlassButton
          icon={<PencilSimple size={18} color={colors.textPrimary} weight="regular" />}
          onPress={() => state.toggleRenaming(pack.name)}
          accessibilityLabel="Pack bearbeiten"
          size={44}
        />
      )}
    </>
  );

  const body = (
    <>
      {infoColumn ? null : (
        <View style={sharedStyles.topBar}>
          <GlassButton
            icon={<CaretLeft size={20} color={colors.textPrimary} weight="bold" />}
            onPress={state.closePack}
            accessibilityLabel="Zurück zu den Packs"
            size={44}
          />
          <View style={sharedStyles.spacer} />
          {headerButtons}
        </View>
      )}

      <View style={styles.flex}>
      <ScrollView
        ref={scrollRef}
        scrollEnabled={move.drag.drag == null && !dragSelect.dragging}
        showsVerticalScrollIndicator={false}
        onScroll={(event) => {
          dragSelect.onScroll(event);
          scrubber.onScroll(event);
        }}
        onContentSizeChange={scrubber.onContentSizeChange}
        scrollEventThrottle={16}
        onLayout={(e) => {
          gridFit.onViewportLayout(e);
          scrubber.setHeight(e.nativeEvent.layout.height);
          dragSelect.onViewportLayout(e);
        }}
        contentContainerStyle={[
          styles.content,
          infoColumn && { paddingTop: insets.top + Space.lg },
          multiSelectMode && { paddingBottom: BOTTOM_NAV_SPACE + ACTION_BAR_SPACE * (showTray ? 1.5 + move.rows / 2 : 1) },
        ]}
      >
        {infoColumn ? null : (
          <View style={styles.heroHeader} onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}>
            <PackDetailHero pack={pack} count={realStickers.length} onActivate={() => onActivatePack(pack.identifier)} />
            {realStickers.length > 0 && (
              <View style={[styles.selectionRow, gridWidth != null && { width: gridWidth, alignSelf: 'center' }]}>
                <AnimatedCount
                  value={multiSelectMode ? selected.length : realStickers.length}
                  text={selectionLabel}
                  style={[styles.selectionText, { color: colors.textPrimary }]}
                />
                {!multiSelectMode && (
                  <Text style={[styles.selectionHint, { color: colors.textSecondary }]}>
                    {dragOutside ? 'Halten und in eine App ziehen' : 'Halten zum Auswählen'}
                  </Text>
                )}
              </View>
            )}
          </View>
        )}

        {realStickers.length === 0 ? (
          <>
            <Card style={styles.empty}>
              <Stack size={26} color={colors.textSecondary} weight="regular" />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Noch keine Sticker in diesem Pack.
              </Text>
            </Card>
            <View onLayout={gridFit.onGridLayout}>
              <StickerGrid
                stickers={[]}
                multiSelectMode={false}
                selectedFileNames={[]}
                onPressSticker={state.pressSticker}
                onLongPressSticker={state.longPressSticker}
                onAddNew={() => setPicking(true)}
                fit={gridFit.fit}
              />
            </View>
          </>
        ) : (
          <>
            {infoColumn && (
              <View style={[styles.selectionRow, gridWidth != null && { width: gridWidth, alignSelf: 'center' }]}>
                <AnimatedCount
                  value={multiSelectMode ? selected.length : realStickers.length}
                  text={selectionLabel}
                  style={[styles.selectionText, { color: colors.textPrimary }]}
                />
                {!multiSelectMode && (
                  <Text style={[styles.selectionHint, { color: colors.textSecondary }]}>
                    {dragOutside ? 'Halten und in eine App ziehen' : 'Halten zum Auswählen'}
                  </Text>
                )}
              </View>
            )}
            <GestureDetector gesture={zoom.pinch}>
            <GestureDetector gesture={dragSelect.gesture}>
            <GestureDetector gesture={move.drag.gesture}>
            <View
              onLayout={(e) => {
                gridFit.onGridLayout(e);
                dragSelect.onGridLayout(e);
                move.drag.onGridWidth(e.nativeEvent.layout.width);
              }}
            >
              <StickerGrid
                dragPackId={dragOutside ? pack.identifier : undefined}
                columns={zoom.columns}
                stickers={shownStickers}
                arriving={arriving}
                lifted={move.drag.drag?.files}
                animateLayout={move.drag.drag != null || move.drag.preview != null}
                playAnimated={playAnimated}
                multiSelectMode={multiSelectMode}
                selectedFileNames={selectedFileNames}
                onPressSticker={state.pressSticker}
                onLongPressSticker={state.longPressSticker}
                onMoveSticker={move.moveBy}
                onAddNew={canAddSticker ? () => setPicking(true) : undefined}
                fit={gridFit.fit}
              />
            </View>
            </GestureDetector>
            </GestureDetector>
            </GestureDetector>
          </>
        )}
      </ScrollView>
      {!multiSelectMode && move.drag.drag == null && scrubber.maxScroll > Space.md && scrubber.trackHeight > 64 && (
        <GalleryScrubber accessibilityLabel="Sticker im Pack schnell scrollen" top={scrubber.top}
          scrollY={scrubber.scrollY} maxScroll={scrubber.maxScroll}
          trackHeight={scrubber.trackHeight} onScrollTo={scrubber.onScrollTo} />
      )}
      </View>

      {/* Nothing picked: no bar at all (the header says "0 ausgewählt"). */}
      {!onActionBar && multiSelectMode && !showTray && selected.length > 0 && (
        <View pointerEvents="box-none" style={styles.barAnchor}>
          <StickerActionBar
            count={selected.length}
            onShare={() => actions.shareStickers(selectedNames)}
            onCopy={() => actions.startCopy(selectedNames)}
            onEdit={() => selected[0] && actions.adjust(selected[0])}
            onDelete={() => state.deleteStickers(pack.identifier, selectedNames)}
            onSort={() => setTrayOpen(true)}
            style={barBoxStyle}
          />
        </View>
      )}
      <PackMoveLayer
        showTray={showTray}
        trayStyle={styles.barAnchor}
        trayBoxStyle={barBoxStyle}
        onClose={() => {
          setTrayOpen(false);
          state.exitSelection();
        }}
        targets={move.targets}
        rows={move.rows}
        onRows={move.setRows}
        hover={move.drag.hover}
        onPressSlot={move.pressSlot}
        onTrayLayout={move.drag.onTrayLayout}
        page={move.drag.page}
        onPage={move.drag.setPage}
        liftedUris={move.drag.drag?.uris ?? []}
        liftedCount={move.drag.drag?.files.length ?? 0}
        liftedSize={move.tile}
        liftedStyle={move.drag.liftedStyle}
        settle={move.drag.settle}
        onSettleComplete={move.drag.clearSettle}
        notice={
          actions.share.message && !pending && !actions.soundUndo ? (
            <View style={styles.toast} pointerEvents="none">
              <Toast message={actions.share.message} />
            </View>
          ) : null
        }
      />
      {/* A page of its own: the grid underneath keeps its place. */}
      <PageModal visible={state.renaming} onRequestClose={state.closeRenaming}>
        <SafeAreaProvider>
          <PackEditView
            pack={pack}
            name={state.renameText}
            onChangeName={state.setRenameText}
            onCancel={state.closeRenaming}
            onSave={() => state.saveRename(pack.identifier)}
            onDelete={() => state.confirmDeletePack(pack)}
          />
        </SafeAreaProvider>
      </PageModal>
      <GalleryPickerSheet
        visible={picking}
        title={`Neuer Sticker für „${pack.name}“`}
        onSelect={(media) => onStartSticker(pack.identifier, media)}
        onPickFiles={() => onNewSticker(pack.identifier)}
        onClose={() => setPicking(false)}
      />
      <PackDetailOverlays pack={pack} packs={packs} stickers={realStickers} state={state} actions={actions} />
    </>
  );

  // One tree for upright and across: rotating never unmounts the grid.
  return (
    <View style={[sharedStyles.root, infoColumn && styles.row, { backgroundColor: colors.bg }]}>
      {infoColumn ? (
        <PackInfoColumn
          pack={pack}
          count={realStickers.length}
          onActivate={() => onActivatePack(pack.identifier)}
          onBack={state.closePack}
          buttons={headerButtons}
        />
      ) : null}
      <View ref={paneRef} onLayout={measurePane} collapsable={false} style={styles.flex}>
        {body}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  flex: { flex: 1 },
  heroHeader: { gap: Space.md },
  barAnchor: {
    position: 'absolute',
    left: Space.lg,
    right: Space.lg,
    bottom: NAV_BAR_BOTTOM,
    alignItems: 'center',
  },
  barFull: { width: '100%' },
  toast: { maxWidth: '100%', marginBottom: Space.sm },
  content: {
    paddingHorizontal: GridLayout.edgeInset,
    paddingBottom: BOTTOM_NAV_SPACE + Space.md,
    gap: Space.md,
  },
  selectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.sm,
    paddingTop: Space.xs,
  },
  selectionText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.lg,
  },
  selectionHint: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.body,
  },
  empty: {
    alignItems: 'center',
    gap: Space.sm,
    padding: Space.xl,
  },
  emptyText: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.body,
    textAlign: 'center',
  },
});
