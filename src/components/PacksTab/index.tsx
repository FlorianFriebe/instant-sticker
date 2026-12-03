import React from 'react';
import type { StickerItemInfo, StickerPackInfo } from '../../types';
import { PackDetailView } from './PackDetailView';
import { PackListView } from './PackListView';
import { usePacksTab } from './usePacksTab';

interface PacksTabProps {
  packs: StickerPackInfo[];
  onRefresh: () => Promise<void> | void;
  onCreatePack: (name: string, animated: boolean) => void;
  onRenamePack: (packIdentifier: string, newName: string) => void;
  onDeletePack: (packIdentifier: string) => void;
  onDeleteSticker: (packIdentifier: string, fileName: string) => Promise<void> | void;
  onSetPackTrayIcon: (packIdentifier: string, fileName: string) => void;
  onActivatePack: (packIdentifier: string) => void;
  /** Picks media and opens the editor with this pack as the target. */
  onNewSticker: (packIdentifier: string) => void;
  /** Opens a pack sticker again in the editor ("Anpassen"). */
  onAdjustSticker: (packIdentifier: string, sticker: StickerItemInfo) => void;
}

export const PacksTab: React.FC<PacksTabProps> = ({
  packs,
  onActivatePack,
  onNewSticker,
  onAdjustSticker,
  ...actions
}) => {
  const state = usePacksTab({ packs, ...actions });

  if (state.activePack) {
    return (
      <PackDetailView
        pack={state.activePack}
        packs={packs}
        onRefresh={actions.onRefresh}
        state={state}
        onActivatePack={onActivatePack}
        onNewSticker={onNewSticker}
        onAdjustSticker={onAdjustSticker}
      />
    );
  }

  return <PackListView packs={packs} state={state} onActivatePack={onActivatePack} />;
};
