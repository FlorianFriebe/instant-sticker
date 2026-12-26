/** Moves stickers of the open pack into another pack or a new one ("Auf ein Pack ziehen"). */
import { useState } from 'react';
import { type NoticeKind } from '../../app/noticeTime';
import { haptic } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import type { StickerPackInfo } from '../../types';
import { findNewPack } from './packSelection';
import { copyToast } from './useStickerActions';
import { nextPackName } from '../PreviewExportModal/packLimits';

interface UseMoveStickersArgs {
  pack: StickerPackInfo;
  packs: StickerPackInfo[];
  onRefresh: () => Promise<void> | void;
  toast: (message: string, kind?: NoticeKind) => void;
  /** After a move: leave the selection. */
  onDone: () => void;
}

export function useMoveStickers({ pack, packs, onRefresh, toast, onDone }: UseMoveStickersArgs) {
  const [busy, setBusy] = useState(false);

  const run = async (files: string[], target: () => Promise<StickerPackInfo>) => {
    if (busy || files.length === 0) return;
    setBusy(true);
    try {
      const to = await target();
      for (const file of files) await WaStickerBridge.moveStickerToPack(pack.identifier, file, to.identifier);
      haptic('add');
      await onRefresh();
      toast(copyToast(files.length, to.name, true));
      onDone();
    } catch (e) {
      toast(e instanceof Error && e.message ? e.message : 'Das hat nicht geklappt.', 'long');
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    moveTo: (files: string[], target: StickerPackInfo) => run(files, async () => target),
    /** "+ Neu": a new pack of the same kind named "<Pack> 2" takes the stickers. */
    moveToNew: (files: string[]) =>
      run(files, async () => {
        const name = nextPackName(pack.name, packs.map((p) => p.name));
        const before = await WaStickerBridge.getPacks();
        const after = await WaStickerBridge.createPack(name, pack.animated);
        const created = findNewPack(before, after, name, pack.animated);
        if (!created) throw new Error('Das neue Pack wurde nicht gefunden.');
        return created;
      }),
  };
}
