/**
 * "Packs" tab: switches between the pack list and one pack, with the sticker viewer on top.
 * Tablets start on the overview of big cards (3 per row across, 2 upright); across, an open
 * pack gets all packs beside it as a floating card on the control side (see handSide), which
 * folds away to a handle and moves to the other side with it.
 */
import React, { useCallback, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type HandSide, useHandSide } from '../../app/handSide';
import { useTheme } from '../../ThemeContext';
import { Radii, SideLayout, Space } from '../../theme';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import { WIDE_WINDOW } from '../CreateTab/galleryLayout';
import { SideHandle } from '../ui/SideHandle';
import type { NewStickerSource } from '../CreateTab/NewStickerSheet';
import type { LoadedMedia, StickerItemInfo, StickerOpenRequest, StickerPackInfo } from '../../types';
import { GrowFromCard } from './GrowFromCard';
import { PackDeleteDialog } from './PackDeleteDialog';
import { PackDetailView } from './PackDetailView';
import { PackListView } from './PackListView';
import { TrashPage } from './TrashPage';
import { TrashRow } from './TrashRow';
import { useTrash } from './useTrash';
import { sortPacks } from './packSort';
import { usePackSort } from './usePackSort';
import { filterPacks, packLayoutFor, type PackKind } from './packFilter';
import { usePackLayout } from './usePackLayout';
import { usePacksTab } from './usePacksTab';

interface PacksTabProps {
  /** The tab is on screen (it stays mounted beside "Erstellen"). */
  active?: boolean;
  packs: StickerPackInfo[];
  /** False until the first pack load finished: grey cards instead of the empty state. */
  packsLoaded?: boolean;
  onRefresh: () => Promise<void> | void;
  onCreatePack: (name: string, animated: boolean) => void;
  onRenamePack: (packIdentifier: string, newName: string) => void;
  onDeletePack: (packIdentifier: string) => void;
  onDeleteSticker: (packIdentifier: string, fileName: string) => Promise<void> | void;
  onSetPackTrayIcon: (packIdentifier: string, fileName: string) => void;
  onActivatePack: (packIdentifier: string) => void;
  /** "Dateien": Android's picker, then the editor with this pack as the target. */
  onNewSticker: (packIdentifier: string) => void;
  /** Opens the editor with media from the in-app gallery, this pack as the target. */
  onStartSticker: (packIdentifier: string, media: LoadedMedia) => void;
  /** Opens a pack sticker again in the editor ("Bearbeiten"). */
  onAdjustSticker: (packIdentifier: string, sticker: StickerItemInfo) => void;
  /** Opens a sticker's large view (homescreen widget). */
  openRequest?: StickerOpenRequest | null;
  /** Home "+" → "Neues Pack": a new time stamp opens the new-pack sheet. */
  createPackRequest?: number | null;
  /** Tap on the open "Packs" tab: a new time stamp goes back to the list of all packs. */
  overviewRequest?: number | null;
  /** Header "+": the ways to start a new sticker (same sheet as on the home tab). */
  stickerSources: NewStickerSource[];
  /** Gear in the header: the settings, like on the home tab. */
  onOpenSettings: () => void;
}

export const PacksTab: React.FC<PacksTabProps> = ({
  packs: storedPacks,
  packsLoaded = true,
  onActivatePack,
  onNewSticker,
  onAdjustSticker,
  onStartSticker,
  openRequest = null,
  createPackRequest = null,
  overviewRequest = null,
  stickerSources,
  onOpenSettings,
  active = true,
  ...actions
}) => {
  const [sort, setSort] = usePackSort();
  const [side, setSide] = useHandSide();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  /** Tablet across: the "Alle Packs" card beside the open pack is folded away. */
  const [folded, setFolded] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const trash = useTrash(storedPacks, active, () => void actions.onRefresh());
  const [kind, setKind] = useState<PackKind>('all');
  const [layoutChoice, setLayoutChoice] = usePackLayout();
  const sorted = sortPacks(storedPacks, sort);
  const packs = filterPacks(sorted, kind);
  const { width, height } = useWindowDimensions();
  const wide = width >= WIDE_WINDOW;
  const across = wide && width > height;
  const packLayout = packLayoutFor(layoutChoice, wide);
  const state = usePacksTab({
    packs,
    openRequest,
    createPackRequest,
    overviewRequest,
    active,
    ...actions,
  });

  const deleteDialog = (
    <PackDeleteDialog
      packs={state.deleteAsk ? [state.deleteAsk] : []}
      onConfirm={state.deletePackNow}
      onCancel={state.cancelDeletePack}
    />
  );
  const withDialog = (node: React.ReactNode) => (
    <>
      {node}
      {deleteDialog}
    </>
  );

  // The pack on screen, also while it shrinks back into its card after "Zurück".
  const [shown, setShown] = useState<StickerPackInfo | null>(state.activePack);
  const [leaving, setLeaving] = useState(false);
  if (state.activePack && state.activePack !== shown) {
    setShown(state.activePack);
    setLeaving(false);
  } else if (!state.activePack && shown && !leaving) {
    // Across the pack sits beside the list and simply goes.
    if (across) setShown(null);
    else setLeaving(true);
  }
  const gone = useCallback(() => {
    setShown(null);
    setLeaving(false);
  }, []);

  const list = (inCard?: { onFold: () => void; side: HandSide }) => (
    <PackListView
      packs={packs}
      loaded={packsLoaded}
      state={state}
      onActivatePack={onActivatePack}
      onDeletePack={actions.onDeletePack}
      onRefresh={actions.onRefresh}
      // The list stays mounted under an open pack (its pictures stay loaded); only the card beside it listens.
      active={active && (inCard != null || state.activePack == null)}
      stickerSources={stickerSources}
      sort={sort}
      onSort={setSort}
      layout={inCard ? 'list' : packLayout}
      columns={across ? 3 : 2}
      cardVariant={inCard ? 'side' : packLayout === 'grid' ? 'tall' : 'row'}
      onOpenSettings={onOpenSettings}
      kind={kind}
      onKind={setKind}
      allPacks={sorted}
      onToggleLayout={() => setLayoutChoice(packLayout === 'grid' ? 'list' : 'grid')}
      currentId={inCard ? (state.activePack?.identifier ?? null) : null}
      inCard={inCard}
      footer={
        inCard ? null : (
          <>
            <TrashRow count={trash.items.length} onPress={() => setTrashOpen(true)} />
            <TrashPage
              visible={trashOpen}
              items={trash.items}
              onClose={() => setTrashOpen(false)}
              onRestore={(id) => void trash.restore(id)}
              onDelete={(id) => void trash.remove(id)}
              onEmpty={() => void trash.empty()}
            />
          </>
        )
      }
    />
  );

  // Tablet across with a pack open: the pack, and all packs as a floating card on the control side.
  if (across && state.activePack) {
    const switchSide = () => setSide(side === 'right' ? 'left' : 'right');
    const handle = <SideHandle side={side} onSwitch={switchSide} onToggle={() => setFolded(!folded)} folded={folded} />;
    const detail = (
      <View style={styles.detail}>
        <PackDetailView
          pack={state.activePack}
          packs={packs}
          onRefresh={actions.onRefresh}
          state={state}
          onActivatePack={onActivatePack}
          onNewSticker={onNewSticker}
          onAdjustSticker={onAdjustSticker}
          onStartSticker={onStartSticker}
        />
      </View>
    );
    if (folded) {
      return withDialog(
        <View style={styles.row}>
          {detail}
          <View
            pointerEvents="box-none"
            style={[styles.floating, side === 'right' ? styles.floatRight : styles.floatLeft]}
          >
            {handle}
          </View>
        </View>
      );
    }
    const card = (
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.segment,
            marginTop: insets.top + Space.md,
            marginBottom: BOTTOM_NAV_SPACE,
          },
        ]}
      >
        {list({ onFold: () => setFolded(true), side })}
      </View>
    );
    return withDialog(
      <View style={styles.row}>
        {side === 'left' && card}
        {side === 'left' && handle}
        {detail}
        {side === 'right' && handle}
        {side === 'right' && card}
      </View>
    );
  }

  // The list stays mounted under the open pack: going back shows it at once, nothing reloads.
  const open = shown != null && !across;
  return withDialog(
    <View style={styles.fill}>
      <View
        style={styles.fill}
        pointerEvents={state.activePack ? 'none' : 'auto'}
        importantForAccessibility={state.activePack ? 'no-hide-descendants' : 'auto'}
      >
        {list()}
      </View>
      {open && shown ? (
        <View style={StyleSheet.absoluteFill}>
          <GrowFromCard key={shown.identifier} origin={state.packOrigin} leaving={leaving} onGone={gone}>
            <PackDetailView
              pack={state.activePack ?? shown}
              packs={packs}
              onRefresh={actions.onRefresh}
              state={state}
              onActivatePack={onActivatePack}
              onNewSticker={onNewSticker}
              onAdjustSticker={onAdjustSticker}
              onStartSticker={onStartSticker}
            />
          </GrowFromCard>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  detail: { flex: 1, alignSelf: 'stretch' },
  card: {
    width: SideLayout.packListWidth,
    alignSelf: 'stretch',
    marginHorizontal: Space.md,
    borderRadius: Radii.xl,
    overflow: 'hidden',
  },
  floating: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    zIndex: 2,
  },
  floatRight: { right: SideLayout.foldedInset },
  floatLeft: { left: SideLayout.foldedInset },
});
