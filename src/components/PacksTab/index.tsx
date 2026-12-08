/**
 * "Packs" tab: switches between the pack list and one pack, with the sticker viewer on top.
 * Tablets across show the list beside the open pack (list on the control side, see handSide);
 * tablets upright show the list as a grid of tall cards.
 */
import React, { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useHandSide } from '../../app/handSide';
import { SideLayout } from '../../theme';
import { WIDE_WINDOW } from '../CreateTab/galleryLayout';
import { SideHandle } from '../ui/SideHandle';
import type { NewStickerSource } from '../CreateTab/NewStickerSheet';
import type { LoadedMedia, StickerItemInfo, StickerOpenRequest, StickerPackInfo } from '../../types';
import { GrowFromCard } from './GrowFromCard';
import { PackDetailView } from './PackDetailView';
import { PackListView } from './PackListView';
import { sortPacks } from './packSort';
import { usePackSort } from './usePackSort';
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
  active = true,
  ...actions
}) => {
  const [sort, setSort] = usePackSort();
  const [side, setSide] = useHandSide();
  const packs = sortPacks(storedPacks, sort);
  const { width, height } = useWindowDimensions();
  const wide = width >= WIDE_WINDOW;
  const split = wide && width > height && packs.length > 0;
  const state = usePacksTab({ packs, openRequest, createPackRequest, overviewRequest, active, split, ...actions });

  // Beside the list there is always a pack open: the first one until another is chosen.
  const first = packs[0]?.identifier;
  const { activePack, openPack } = state;
  useEffect(() => {
    if (split && !activePack && first) openPack(first, null);
  }, [split, activePack, first, openPack]);

  const list = (
    <PackListView
      packs={packs}
      loaded={packsLoaded}
      state={state}
      onActivatePack={onActivatePack}
      onDeletePack={actions.onDeletePack}
      onRefresh={actions.onRefresh}
      active={active}
      stickerSources={stickerSources}
      sort={sort}
      onSort={setSort}
      layout={wide && !split ? 'grid' : 'list'}
      cardVariant={split ? 'side' : wide ? 'tall' : 'row'}
      currentId={split ? (state.activePack?.identifier ?? null) : null}
    />
  );

  if (split) {
    const listSide = (
      <View style={styles.side}>
        {side === 'right' && <SideHandle side="right" onSwitch={() => setSide('left')} />}
        <View style={styles.sideList}>{list}</View>
        {side === 'left' && <SideHandle side="left" onSwitch={() => setSide('right')} />}
      </View>
    );
    const detail = (
      <View style={styles.detail}>
        {state.activePack && (
          <PackDetailView
            pack={state.activePack}
            packs={packs}
            onRefresh={actions.onRefresh}
            state={state}
            onActivatePack={onActivatePack}
            onNewSticker={onNewSticker}
            onAdjustSticker={onAdjustSticker}
            onStartSticker={onStartSticker}
            embedded
          />
        )}
      </View>
    );
    return (
      <View style={styles.row}>
        {side === 'left' && listSide}
        {detail}
        {side === 'right' && listSide}
      </View>
    );
  }

  if (state.activePack) {
    return (
      <GrowFromCard key={state.activePack.identifier} origin={state.packOrigin}>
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
      </GrowFromCard>
    );
  }

  return list;
};

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row' },
  detail: { flex: 1 },
  side: { width: SideLayout.packListWidth + SideLayout.grabWidth, flexDirection: 'row' },
  sideList: { flex: 1 },
});
