import { useState } from 'react';
import { haptic } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import type { StickerItemInfo, StickerPackInfo } from '../../types';
import { useShareSheet } from '../share';

interface UseStickerActionsArgs {
  pack: StickerPackInfo;
  onRefresh: () => Promise<void> | void;
  onSetTrayIcon: (packIdentifier: string, fileName: string) => void;
  /** Opens a sticker of this pack again in the editor ("Anpassen"). */
  onAdjustSticker: (packIdentifier: string, sticker: StickerItemInfo) => void;
  /** Leaves the action mode and the full-screen view. */
  onDone: () => void;
}

/**
 * Actions of the pack detail view on one or more stickers: Teilen, Kopieren,
 * Bearbeiten (emoji tags, pack icon) and Anpassen. Löschen stays in usePacksTab.
 */
export function useStickerActions({ pack, onRefresh, onSetTrayIcon, onAdjustSticker, onDone }: UseStickerActionsArgs) {
  const share = useShareSheet(pack);
  const [copying, setCopying] = useState<string[] | null>(null);
  const [editing, setEditing] = useState<StickerItemInfo | null>(null);
  const [busy, setBusy] = useState(false);

  const fail = (e: unknown) => share.toast(e instanceof Error && e.message ? e.message : 'Das hat nicht geklappt.');

  const shareStickers = (fileNames: string[]) => {
    const [first] = fileNames;
    if (first === undefined) return;
    share.open(fileNames.length === 1 ? { kind: 'sticker', fileName: first } : { kind: 'selection', fileNames });
  };

  const copyTo = async (target: StickerPackInfo) => {
    if (!copying || busy) return;
    setBusy(true);
    try {
      for (const file of copying) {
        await WaStickerBridge.copyStickerToPack(pack.identifier, file, target.identifier);
      }
      haptic('add');
      await onRefresh();
      share.toast(
        copying.length === 1 ? `Kopie in „${target.name}“ gespeichert` : `${copying.length} Kopien in „${target.name}“`
      );
      setCopying(null);
      onDone();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const saveEmojis = async (emojis: string[]) => {
    if (!editing || busy) return;
    setBusy(true);
    try {
      await WaStickerBridge.setStickerEmojis(pack.identifier, editing.fileName, emojis);
      haptic('success');
      await onRefresh();
      setEditing(null);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const makeTrayIcon = () => {
    if (!editing) return;
    onSetTrayIcon(pack.identifier, editing.fileName);
    haptic('success');
    share.toast('Ist jetzt das Pack-Icon');
    setEditing(null);
    onDone();
  };

  const adjust = (sticker: StickerItemInfo) => {
    onDone();
    onAdjustSticker(pack.identifier, sticker);
  };

  return {
    share,
    shareStickers,
    copying,
    startCopy: (fileNames: string[]) => {
      if (fileNames.length > 0) setCopying(fileNames);
    },
    cancelCopy: () => setCopying(null),
    copyTo,
    editing,
    startEdit: setEditing,
    cancelEdit: () => setEditing(null),
    saveEmojis,
    makeTrayIcon,
    adjust,
    busy,
  };
}

export type StickerActions = ReturnType<typeof useStickerActions>;
