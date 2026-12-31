/**
 * "Packs" tab: the pack list, and one pack on top of it (it grows out of its card and shrinks back),
 * with the sticker viewer above. Tablets start on the overview of big cards (3 per row across,
 * 2 upright); across, an open pack shows an info column on the left and the grid on the right (P2).
 */
import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import type { ViewHandle } from '../../motion';
import { WIDE_WINDOW } from '../CreateTab/galleryLayout';
import type { NewStickerSource } from '../CreateTab/NewStickerSheet';
import type { BottomBarOverlay } from '../navMetrics';
import type { ArrivingSticker } from '../../app/usePackArrival';
import type { LoadedMedia, StickerItemInfo, StickerOpenRequest, StickerPackInfo } from '../../types';
import { GrowFromCard } from './GrowFromCard';
import { PackDeleteDialog } from './PackDeleteDialog';
import { PackDetailView } from './PackDetailView';
import { PackListView } from './PackListView';
import { TrashPage } from './TrashPage';
import { TrashRow } from './TrashRow';
import { TrashTile } from './TrashTile';
import { useTrash } from './useTrash';
import { sortPacks } from './packSort';
import { usePackSort } from './usePackSort';
import { filterPacks, packLayoutFor, type PackKind } from './packFilter';
import { usePackLayout } from './usePackLayout';
import { usePacksTab } from './usePacksTab';

interface PacksTabProps {
  /** The tab is on screen (it stays mounted beside "Erstellen"). */
  active?: boolean;
  /** Laid out under the finished sticker: pictures stand still, this sticker's tile stays empty until it lands. */
  arriving?: ArrivingSticker;
  onActionBar?: (bar: BottomBarOverlay | null) => void;
  onHideBottomNav?: (hidden: boolean) => void;
  packs: StickerPackInfo[];
  /** False until the first pack load finished: grey cards instead of the empty state. */
  packsLoaded?: boolean;
  onRefresh: () => Promise<void> | void;
  onCreatePack: (name: string, animated: boolean) => Promise<boolean> | boolean;
  onRenamePack: (packIdentifier: string, newName: string) => Promise<boolean> | boolean;
  onDeletePack: (packIdentifier: string) => Promise<boolean> | boolean;
  onDeleteSticker: (packIdentifier: string, fileName: string) => Promise<boolean> | boolean;
  onSetPackTrayIcon: (packIdentifier: string, fileName: string) => Promise<boolean> | boolean;
  onActivatePack: (packIdentifier: string) => void;
  /** "Dateien": Android's picker, then the editor with this pack as the target. */
  onNewSticker: (packIdentifier: string) => void;
  /** Opens the editor with media from the in-app gallery, this pack as the target. */
  onStartSticker: (packIdentifier: string, media: LoadedMedia) => void;
  /** Opens a pack sticker again in the editor ("Bearbeiten"). */
  onAdjustSticker: (packIdentifier: string, sticker: StickerItemInfo, sound?: boolean) => void;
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

/** Memoised: App passes stable callbacks, so the tab redraws only when its own data changes. */
export const PacksTab = memo(function PacksTab({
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
  arriving,
  onActionBar,
  onHideBottomNav,
  ...actions
}: PacksTabProps) {
  const [sort, setSort] = usePackSort();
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

  useEffect(() => {
    if (!active) {
      onActionBar?.(null);
      onHideBottomNav?.(false);
    }
  }, [active, onActionBar, onHideBottomNav]);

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
  // `leaving` too: the same pack tapped again while it closes opens again.
  if (state.activePack && (state.activePack !== shown || leaving)) {
    setShown(state.activePack);
    setLeaving(false);
  } else if (!state.activePack && shown && !leaving) {
    setLeaving(true);
  }
  const gone = useCallback(() => {
    setShown(null);
    setLeaving(false);
  }, []);

  /** The cards of the list: an open pack closes back into its own. */
  const cards = useRef(new Map<string, ViewHandle>());

  const list = () => (
    <PackListView
      cards={cards}
      packs={packs}
      loaded={packsLoaded}
      state={state}
      onActivatePack={onActivatePack}
      onDeletePack={actions.onDeletePack}
      onRefresh={actions.onRefresh}
      // The list stays mounted under an open pack (its pictures stay loaded) but does not listen.
      active={active && state.activePack == null}
      stickerSources={stickerSources}
      sort={sort}
      onSort={setSort}
      layout={packLayout}
      columns={across ? 3 : 2}
      cardVariant={packLayout === 'grid' ? 'tall' : 'row'}
      onOpenSettings={onOpenSettings}
      kind={kind}
      onKind={setKind}
      allPacks={sorted}
      onToggleLayout={() => setLayoutChoice(packLayout === 'grid' ? 'list' : 'grid')}
      onActionBar={onActionBar}
      footer={(place) => (
        <>
          {place === 'tile' && trash.items.length > 0 ? (
            <TrashTile items={trash.items} onPress={() => setTrashOpen(true)} />
          ) : (
            <TrashRow count={trash.items.length} onPress={() => setTrashOpen(true)} />
          )}
          <TrashPage
            visible={trashOpen}
            items={trash.items}
            onClose={() => setTrashOpen(false)}
            onRestore={(id) => void trash.restore(id)}
            onDelete={(id) => void trash.remove(id)}
            onEmpty={() => void trash.empty()}
          />
        </>
      )}
    />
  );

  // The list stays mounted under the open pack: going back shows it at once, nothing reloads.
  const open = shown != null;
  return withDialog(
    <View style={styles.fill}>
      {/* Not collapsable: the header's zIndex must not lift it above the open pack. */}
      <View
        collapsable={false}
        style={styles.fill}
        pointerEvents={state.activePack ? 'none' : 'auto'}
        importantForAccessibility={state.activePack ? 'no-hide-descendants' : 'auto'}
      >
        {list()}
      </View>
      {open && shown ? (
        <View style={StyleSheet.absoluteFill}>
          <GrowFromCard key={shown.identifier} origin={state.packOrigin} card={() => cards.current.get(shown.identifier) ?? null} leaving={leaving} onGone={gone}>
            <PackDetailView
              pack={state.activePack ?? shown}
              packs={packs}
              onRefresh={actions.onRefresh}
              state={state}
              arriving={arriving}
              onActivatePack={onActivatePack}
              onNewSticker={onNewSticker}
              onAdjustSticker={onAdjustSticker}
              onStartSticker={onStartSticker}
              infoColumn={across}
              onActionBar={active ? onActionBar : undefined}
              onTrayVisible={active ? onHideBottomNav : undefined}
            />
          </GrowFromCard>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
