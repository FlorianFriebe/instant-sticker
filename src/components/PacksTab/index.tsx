import React from 'react';
import type { StickerPackInfo } from '../../types';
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
}

export const PacksTab: React.FC<PacksTabProps> = ({
  packs,
  onActivatePack,
  onNewSticker,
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
      />
    );
  }

  return <PackListView packs={packs} state={state} onActivatePack={onActivatePack} />;
};
