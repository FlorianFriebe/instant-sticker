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
  onOpenWhatsApp: () => void;
}

export const PacksTab: React.FC<PacksTabProps> = ({
  packs,
  onActivatePack,
  onOpenWhatsApp,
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
        onOpenWhatsApp={onOpenWhatsApp}
      />
    );
  }

  return <PackListView packs={packs} state={state} />;
};
