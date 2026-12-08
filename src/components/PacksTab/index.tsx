/** "Packs" tab: switches between the pack list and one pack, with the sticker viewer on top. */
import React from 'react';
import type { NewStickerSource } from '../CreateTab/NewStickerSheet';
import type { LoadedMedia, StickerItemInfo, StickerOpenRequest, StickerPackInfo } from '../../types';
import { GrowFromCard } from './GrowFromCard';
import { PackDetailView } from './PackDetailView';
import { PackListView } from './PackListView';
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
  packs,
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
  const state = usePacksTab({ packs, openRequest, createPackRequest, overviewRequest, active, ...actions });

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

  return (
    <PackListView
      packs={packs}
      loaded={packsLoaded}
      state={state}
      onActivatePack={onActivatePack}
      onDeletePack={actions.onDeletePack}
      onRefresh={actions.onRefresh}
      active={active}
      stickerSources={stickerSources}
    />
  );
};
