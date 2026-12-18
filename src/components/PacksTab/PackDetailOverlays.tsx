import React from 'react';
import type { StickerItemInfo, StickerPackInfo } from '../../types';
import { ShareSheetModal } from '../share';
import { CopyToPackSheet } from './CopyToPackSheet';
import { EditStickerSheet } from './EditStickerSheet';
import { StickerViewer } from './StickerViewer';
import type { PacksTabState } from './usePacksTab';
import type { StickerActions } from './useStickerActions';

interface PackDetailOverlaysProps {
  pack: StickerPackInfo;
  packs: StickerPackInfo[];
  /** Real stickers in grid order (without ones waiting for undo). */
  stickers: StickerItemInfo[];
  state: PacksTabState;
  actions: StickerActions;
}

/** Full-screen view and the sheets of the pack detail view (share, copy, edit). */
export const PackDetailOverlays: React.FC<PackDetailOverlaysProps> = ({ pack, packs, stickers, state, actions }) => (
  <>
    <StickerViewer
      packId={pack.identifier}
      stickers={stickers}
      fileName={state.viewing}
      origin={state.viewerOrigin}
      onClose={() => state.setViewing(null)}
      onShare={(s) => actions.shareStickers([s.fileName])}
      onCopy={(s) => actions.startCopy([s.fileName])}
      onEdit={actions.adjust}
      onSound={actions.soundMenu}
      onEditTags={actions.startEdit}
      onMakeTrayIcon={actions.makeTrayIconFor}
      onDelete={(s) => state.deleteStickers(pack.identifier, [s.fileName])}
    />
    <ShareSheetModal pack={pack} state={actions.share} />
    <CopyToPackSheet
      pack={pack}
      packs={packs}
      fileNames={actions.copying}
      busy={actions.busy}
      onPick={actions.copyTo}
      onPickNew={actions.copyToNew}
      onClose={actions.cancelCopy}
    />
    <EditStickerSheet
      sticker={actions.editing}
      busy={actions.busy}
      onSave={actions.saveEmojis}
      onMakeTrayIcon={actions.makeTrayIcon}
      onClose={actions.cancelEdit}
    />
  </>
);
