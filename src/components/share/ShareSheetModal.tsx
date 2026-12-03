import React from 'react';
import type { StickerPackInfo } from '../../types';
import { SheetModal } from '../ui';
import { ShareSheet } from './ShareSheet';
import type { ShareSheetState } from './useShareSheet';

interface ShareSheetModalProps {
  /** Pack the shared stickers belong to; null hides the sheet. */
  pack: StickerPackInfo | null;
  state: ShareSheetState;
}

/** The share sheet in a modal with a dimmed backdrop; back and backdrop tap close it. */
export const ShareSheetModal: React.FC<ShareSheetModalProps> = ({ pack, state }) => (
  <SheetModal visible={pack != null && state.subject != null} onClose={state.close}>
    {pack && <ShareSheet pack={pack} state={state} />}
  </SheetModal>
);
