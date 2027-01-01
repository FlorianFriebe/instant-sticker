/** List of all packs with header, search, multi-select and the "+" button. */
import React, { useEffect, useRef, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  View,
} from 'react-native';
import { Text } from '../ui/Text';
import { GestureDetector } from 'react-native-gesture-handler';
import { CaretLeft, CaretRight, GearSix, X } from '../../icons';
import type { HandSide } from '../../app/handSide';
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated';
import { AnimatedCount, listLayout, measureRect, popIn, shrinkOut, type ViewHandle } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, HeaderLayout, Space } from '../../theme';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import { type BottomBarOverlay } from '../navMetrics';
import type { StickerPackInfo } from '../../types';
import { ShareSheetModal, useShareSheet } from '../share';
import { GlassButton, HeaderPlusIcon, SheetModal, Toast } from '../ui';
import { AllStickersView } from '../AllStickers';
import { HeaderShield } from '../HeaderShield';
import { NewStickerSheet, type NewStickerSource } from '../CreateTab/NewStickerSheet';
import { CreatePackSheet } from './CreatePackSheet';
import { GalleryScrubber } from '../CreateTab/GalleryScrubber';
import { usePackScrubber } from './usePackScrubber';
import { EmptyPacks } from './EmptyPacks';
import { SkeletonPackCards } from '../ui/Skeleton';
import { PackCard } from './PackCard';
import { PackViewPanes, PackViewSwitch, usePackViews } from './PackViews';
import { PackMenuSheet } from './PackMenuSheet';
import { PackFilterBar } from './PackFilterBar';
import { PackDisplaySheet } from './PackDisplaySheet';
import { PackSortSheet } from './PackSortSheet';
import { emptyFilterText, type PackKind } from './packFilter';
import type { PackSort } from './packSort';
import { hasFreePlace } from './packGridMath';
import { PackSelectionBar } from './PackSelectionBar';
import { packsLabel } from './packSelection';
import { usePackDragSelect } from './usePackDragSelect';
import { PackDeleteDialog } from './PackDeleteDialog';
import { usePackSelection } from './usePackSelection';
import { StickerSearchSheet } from './StickerSearchSheet';
import { STATUS_BAR_INSET, sharedStyles } from './sharedStyles';
import type { PacksTabState } from './usePacksTab';

/** Round icon button in the header, same as on the home screen. */
const ICON_BTN = 44;
/** Full height of the header, status bar included; HeaderShield draws its orange surface. */
export const PACKS_HEADER_HEIGHT = STATUS_BAR_INSET + Space.lg * 2 + HeaderLayout.row;
const ICON_SIZE = 20;
/** Solid icons on the header's white buttons. */
const HEADER_ICON = 22;
/** Does nothing: "Alle Sticker" on its way out no longer changes the bottom bar. */
const ignoreBar = () => {};
/** Grey cards while the packs load. */
const SKELETON_CARDS = 4;

interface PackListViewProps {
  /** Filled with the card of every pack, by pack id. */
  cards: React.RefObject<Map<string, ViewHandle>>;
  packs: StickerPackInfo[];
  /** False until the first load finished: grey cards instead of "Noch keine Packs". */
  loaded: boolean;
  state: PacksTabState;
  /** Adds or refreshes a pack in WhatsApp straight from its card. */
  onActivatePack: (packIdentifier: string) => void;
  onDeletePack: (packIdentifier: string) => Promise<boolean> | boolean;
  onRefresh: () => Promise<void> | void;
  /** The tab is on screen (back clears a pack selection only then). */
  active: boolean;
  /** Header "+": ways to start a sticker; the sheet adds "Neues Pack" on top. */
  stickerSources: NewStickerSource[];
  /** The "Mülleimer" after the packs: a tile in a free place of the grid, else a row. */
  footer?: (place: 'tile' | 'row') => React.ReactNode;
  /** Order of the packs (they come sorted) and changing it. */
  sort: PackSort;
  onSort: (sort: PackSort) => void;
  /**
   * "list": cards below each other (phone, list beside the open pack). "grid": two tall cards
   * per row (tablet upright).
   */
  layout?: 'list' | 'grid';
  /** Card look (see PackCard). */
  cardVariant?: 'row' | 'side' | 'tall';
  /** Pack open beside the list (tablet across). */
  currentId?: string | null;
  /** Cards per row in the "grid" layout (tablet across: 3, upright: 2). */
  columns?: number;
  /**
   * Tablet across with a pack open: the list is a floating card beside it, headed "Alle Packs"
   * with a button that folds it away (instead of the orange "Packs" header).
   */
  inCard?: { onFold: () => void; side: HandSide };
  /** Gear in the header, like on the home tab. */
  onOpenSettings: () => void;
  /** Filter row: which kind of packs shows (the list comes filtered already). */
  kind: PackKind;
  onKind: (kind: PackKind) => void;
  /** All packs before the kind filter (search and sort buttons depend on them). */
  allPacks: StickerPackInfo[];
  onToggleLayout: () => void;
  onActionBar?: (bar: BottomBarOverlay | null) => void;
}

export const PackListView: React.FC<PackListViewProps> = ({
  cards,
  packs,
  loaded,
  state,
  onActivatePack,
  onDeletePack,
  onRefresh,
  active,
  stickerSources,
  sort,
  onSort,
  layout = 'list',
  cardVariant = 'row',
  currentId = null,
  columns = 2,
  inCard,
  footer,
  onOpenSettings,
  kind,
  onKind,
  allPacks,
  onToggleLayout,
  onActionBar,
}) => {
  const { colors } = useTheme();
  const [panel, setPanel] = useState<'display' | 'sort' | 'search' | null>(null);
  const closePanel = () => setPanel(null);
  const [listWidth, setListWidth] = useState(0);
  // `columns` cards per row in the grid layout.
  const cardWidth =
    layout === 'grid' && listWidth > 0 ? (listWidth - Space.lg * 2 - Space.md * (columns - 1)) / columns : undefined;
  const trashTile = cardWidth !== undefined && hasFreePlace(packs.length, columns);
  const { creating, refreshing, toastMsg } = state;
  const [menuPackId, setMenuPackId] = useState<string | null>(null);
  const [sharePackId, setSharePackId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  /** #218: the pack cards or every sticker of every pack in one grid. */
  const hasStickers = allPacks.some((p) => p.realStickerCount > 0);
  const canSwitch = !inCard && hasStickers;
  const views = usePackViews(canSwitch);
  const showStickers = views.view === 'stickers';
  /** The orange header covers the top of the lists; the floating card has none. */
  const covered = inCard ? 0 : HeaderLayout.overlap;
  const menuPack = packs.find((p) => p.identifier === menuPackId) ?? null;
  const sharePack = packs.find((p) => p.identifier === sharePackId) ?? null;
  const packShare = useShareSheet(sharePack);
  const closeMenu = () => setMenuPackId(null);
  // U2: the pack grows out of its card, so the card's place on screen goes along.
  const openPack = (packId: string) =>
    measureRect(cards.current.get(packId) ?? null, (rect) => state.openPack(packId, rect));
  const sharePackSheet = (packId: string) => {
    setSharePackId(packId);
    packShare.open({ kind: 'pack' });
  };
  const selection = usePackSelection({
    packs,
    active,
    onDeletePack,
    onRefresh,
    onShareOne: sharePackSheet,
    showToast: state.showToast,
  });
  // Long press selects a pack; dragging on selects the packs the finger passes over.
  const listRef = useRef<ScrollViewInstance>(null);
  const scrubber = usePackScrubber(listRef, covered);
  const dragSelect = usePackDragSelect({
    active: active && !showStickers,
    coveredTop: covered,
    ids: packs.map((p) => p.identifier),
    selected: selection.selected,
    onChange: selection.set,
    listRef,
  });

  const activeBarReport = active ? onActionBar : undefined;

  useEffect(() => {
    if (!onActionBar || showStickers) return;
    if (!active || !selection.selecting) {
      onActionBar(null);
      return;
    }
    const count = selection.selected.length;
    onActionBar({
      key: 'pack-selection',
      desiredWidth: count > 1 ? 380 : 300,
      content: (
        <PackSelectionBar
          embedded
          count={count}
          busy={selection.busy}
          onShare={selection.share}
          onBackup={() => void selection.backup()}
          onMerge={selection.merge}
          onDelete={selection.remove}
        />
      ),
    });
    return () => onActionBar(null);
  }, [onActionBar, showStickers, active, selection]);

  return (
    <View style={sharedStyles.root} collapsable={false} onStartShouldSetResponderCapture={dragSelect.onTouchCapture}>
      {inCard ? (
        <View style={styles.cardHeader}>
          <Text accessibilityRole="header" style={[styles.cardTitle, { color: colors.textPrimary }]}>Alle Packs</Text>
          <GlassButton
            size={ICON_BTN}
            accessibilityLabel="Liste einklappen"
            onPress={inCard.onFold}
            icon={
              inCard.side === 'right' ? (
                <CaretRight size={ICON_SIZE} color={colors.textPrimary} weight="bold" />
              ) : (
                <CaretLeft size={ICON_SIZE} color={colors.textPrimary} weight="bold" />
              )
            }
          />
        </View>
      ) : null}
      {inCard ? null : <HeaderShield height={PACKS_HEADER_HEIGHT} />}
      <View style={[styles.header, inCard ? styles.hidden : null]}>
        {selection.selecting ? (
          <>
            <GlassButton
              onAccent
              size={ICON_BTN}
              accessibilityLabel="Auswahl beenden"
              onPress={selection.clear}
              icon={<X size={ICON_SIZE} color={colors.headerIcon} weight="bold" />}
            />
            <View style={styles.titleWrap}>
              <AnimatedCount
                value={selection.selected.length}
                text={packsLabel(selection.selected.length)}
                style={[styles.titleText, { color: colors.headerText }]}
              />
            </View>
          </>
        ) : (
          <>
            {/* Same place and look as the home "+": one sheet for a new pack or sticker. */}
            <GlassButton
              onAccent
              size={ICON_BTN}
              accessibilityLabel="Neu erstellen"
              onPress={() => setNewOpen(true)}
              icon={<HeaderPlusIcon size={HEADER_ICON} color={colors.headerIcon} />}
            />
            <Text accessibilityRole="header" style={[styles.title, { color: colors.headerText }]}>Packs</Text>
            <GlassButton
              onAccent
              size={ICON_BTN}
              accessibilityLabel="Einstellungen"
              onPress={onOpenSettings}
              icon={<GearSix size={HEADER_ICON} color={colors.headerIcon} weight="fill" />}
            />
          </>
        )}
      </View>

      {!loaded && allPacks.length === 0 ? (
        <View style={styles.list}>
          <SkeletonPackCards count={SKELETON_CARDS} />
        </View>
      ) : allPacks.length === 0 ? (
        <View>
          <EmptyPacks onCreate={state.openCreating} />
          <View style={styles.list}>{footer?.('row')}</View>
        </View>
      ) : (
        <View style={[styles.lists, { marginTop: -covered }]}>
        <PackViewPanes views={views} stickers={views.stickersMounted ? (
          <AllStickersView
            packs={allPacks}
            viewSwitch={(offset) => (
              <PackViewSwitch views={views} of="stickers" onChange={(next) => views.choose(next, offset(), listRef)} />
            )}
            coveredTop={covered}
            startOffset={views.startOffset}
            onOpenSticker={state.openSticker}
            onRefresh={onRefresh}
            showToast={state.showToast}
            onActionBar={showStickers ? activeBarReport : ignoreBar}
          />
        ) : null} packs={
        <>
        <GestureDetector gesture={dragSelect.gesture}>
          <ScrollView
            ref={listRef}
            scrollEnabled={!dragSelect.dragging}
            showsVerticalScrollIndicator={false}
            onScroll={(event) => {
              dragSelect.onScroll(event);
              scrubber.onScroll(event);
            }}
            onContentSizeChange={(width, height) => {
              dragSelect.onContentSizeChange(width, height);
              scrubber.onContentSizeChange(width, height);
            }}
            scrollEventThrottle={16}
            onLayout={(e) => {
              dragSelect.onListLayout(e);
              setListWidth(e.nativeEvent.layout.width);
              scrubber.setHeight(e.nativeEvent.layout.height);
            }}
            contentContainerStyle={[styles.list, { paddingTop: covered + Space.md }, layout === 'grid' && styles.grid]}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                progressViewOffset={covered}
                onRefresh={state.handleManualRefresh}
                colors={[colors.accent]}
                progressBackgroundColor={colors.card}
              />
            }
          >
            {/* #285: own full-width row, the grid's row wrap would shrink it to a sliver. */}
            {canSwitch ? (
              <PackViewSwitch
                views={views}
                of="packs"
                onChange={(next) => views.choose(next, scrubber.scrollY.get(), listRef)}
              />
            ) : null}
            {inCard ? null : (
              <PackFilterBar
                kind={kind}
                onKind={onKind}
                onOpenOptions={() => setPanel('display')}
              />
            )}
            {packs.length === 0 ? (
              <Text style={[styles.emptyFilter, { color: colors.textSecondary }]}>{emptyFilterText(kind)}</Text>
            ) : null}
            {/* A new pack pops in (C6); a deleted one shrinks away and the rest move up (C4). */}
            <LayoutAnimationConfig skipEntering>
              {packs.map((pack) => (
                <Animated.View
                  key={pack.identifier}
                  entering={popIn}
                  exiting={shrinkOut}
                  layout={listLayout}
                  onLayout={(e) => dragSelect.onCardLayout(pack.identifier, e)}
                  style={cardWidth ? { width: cardWidth } : undefined}
                >
                  <View
                    collapsable={false}
                    ref={(v) => {
                      if (v) cards.current.set(pack.identifier, v);
                      else cards.current.delete(pack.identifier);
                    }}
                  >
                    <PackCard
                      pack={pack}
                      onActionPressIn={dragSelect.onActionPressIn}
                      selecting={selection.selecting}
                      selected={selection.selected.includes(pack.identifier)}
                      onPress={() =>
                        selection.selecting ? selection.toggle(pack.identifier) : openPack(pack.identifier)
                      }
                      onMenu={() => setMenuPackId(pack.identifier)}
                      onUpdate={() => onActivatePack(pack.identifier)}
                      variant={cardVariant}
                      current={pack.identifier === currentId}
                    />
                  </View>
                </Animated.View>
              ))}
            </LayoutAnimationConfig>
            <Animated.View layout={listLayout} style={trashTile ? { width: cardWidth } : styles.fullRow}>
              {footer?.(trashTile ? 'tile' : 'row')}
            </Animated.View>
          </ScrollView>
        </GestureDetector>
        {active && !showStickers && !selection.selecting && scrubber.maxScroll > Space.md && scrubber.trackHeight > 64 && (
          <GalleryScrubber compact accessibilityLabel="Pack-Liste schnell scrollen" top={scrubber.top}
            scrollY={scrubber.scrollY} maxScroll={scrubber.maxScroll}
            trackHeight={scrubber.trackHeight} onScrollTo={scrubber.onScrollTo} />
        )}
        </>
        } />
        </View>
      )}

      <View style={styles.bottom} pointerEvents="box-none">
        {toastMsg ?? packShare.message ? (
          <View style={styles.toast} pointerEvents="none">
            <Toast message={toastMsg ?? packShare.message ?? ''} />
          </View>
        ) : null}
        {!onActionBar && selection.selecting ? (
          <PackSelectionBar
            count={selection.selected.length}
            busy={selection.busy}
            onShare={selection.share}
            onBackup={() => void selection.backup()}
            onMerge={selection.merge}
            onDelete={selection.remove}
          />
        ) : null}
      </View>

      <SheetModal visible={menuPack != null} onClose={closeMenu} avoidKeyboard>
        {menuPack && (
          <PackMenuSheet
            key={menuPack.identifier}
            pack={menuPack}
            onClose={closeMenu}
            onRename={(name) => {
              closeMenu();
              state.renamePack(menuPack.identifier, name);
            }}
            onShare={() => {
              closeMenu();
              sharePackSheet(menuPack.identifier);
            }}
            onUpdateWhatsApp={() => {
              closeMenu();
              onActivatePack(menuPack.identifier);
            }}
            onDelete={() => {
              closeMenu();
              state.confirmDeletePack(menuPack);
            }}
            onSelect={() => {
              closeMenu();
              selection.start(menuPack.identifier);
            }}
            onSplit={() => {
              closeMenu();
              // "Aufteilen": open the pack with selection on; the tray below moves stickers anywhere.
              state.openPackSelecting(menuPack.identifier);
            }}
          />
        )}
      </SheetModal>

      <ShareSheetModal pack={sharePack} state={packShare} />
      <PackDeleteDialog packs={selection.deleteAsk} onConfirm={selection.confirmRemove} onCancel={selection.cancelRemove} />

      <PackDisplaySheet visible={panel === 'display'} kind={kind} onKind={onKind} layout={layout}
        onToggleLayout={() => { onToggleLayout(); closePanel(); }}
        onOpenSort={allPacks.length > 1 ? () => setPanel('sort') : undefined}
        onOpenSearch={hasStickers ? () => setPanel('search') : undefined}
        onClose={closePanel} />
      <PackSortSheet visible={panel === 'sort'} sort={sort} onChange={onSort} onClose={closePanel} />
      <StickerSearchSheet
        visible={panel === 'search'}
        packs={allPacks}
        onOpenSticker={state.openSticker}
        onClose={closePanel}
      />

      <NewStickerSheet
        visible={newOpen}
        sources={stickerSources}
        packFirst
        onNewPack={state.openCreating}
        onClose={() => setNewOpen(false)}
      />
      <CreatePackSheet
        visible={creating}
        name={state.newName}
        onChangeName={state.setNewName}
        animated={state.newAnimated}
        onChangeAnimated={state.setNewAnimated}
        onSave={state.handleSaveNewPack}
        onClose={state.closeCreating}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  lists: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    paddingTop: STATUS_BAR_INSET + Space.lg,
    paddingBottom: Space.lg,
    // As tall as the home header, so the orange bar keeps its size between tabs.
    minHeight: PACKS_HEADER_HEIGHT,
    // Above the lists and the orange surface (HeaderShield).
    zIndex: 2,
    // Wide screens too: the buttons sit at the left and right edge of the screen.
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    paddingTop: Space.md,
  },
  cardTitle: { flex: 1, fontFamily: Fonts.bold, fontSize: FontSize.lg },
  hidden: { display: 'none' },
  emptyFilter: { width: '100%', textAlign: 'center', fontFamily: Fonts.medium, fontSize: FontSize.md, paddingVertical: Space.xl },
  titleWrap: {
    flex: 1,
    marginLeft: Space.xs,
  },
  titleText: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.headline,
    letterSpacing: -0.6,
  },
  title: {
    flex: 1,
    marginLeft: Space.xs,
    fontFamily: Fonts.bold,
    fontSize: FontSize.headline,
    letterSpacing: -0.6,
  },
  list: {
    padding: Space.lg,
    paddingTop: Space.md,
    paddingBottom: BOTTOM_NAV_SPACE + Space.md,
    gap: Space.sm + 2,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Space.md, rowGap: Space.md },
  fullRow: { width: '100%' },
  bottom: {
    position: 'absolute',
    left: Space.lg,
    right: Space.lg,
    bottom: BOTTOM_NAV_SPACE + Space.sm,
    gap: Space.sm,
  },
  toast: { alignItems: 'center' },
});
