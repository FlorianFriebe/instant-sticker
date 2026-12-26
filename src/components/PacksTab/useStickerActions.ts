/** Actions on selected stickers of a pack: copy, move, delete, emojis, tray icon, adjust. */
import { useEffect, useState } from 'react';
import { haptic } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import type { StickerItemInfo, StickerPackInfo } from '../../types';
import { useShareSheet } from '../share';
import { showDialog } from '../ui/appDialog';
import { UNDO_MS } from './usePendingDelete';
import { findNewPack } from './packSelection';

interface UseStickerActionsArgs {
  pack: StickerPackInfo;
  onRefresh: () => Promise<void> | void;
  onSetTrayIcon: (packIdentifier: string, fileName: string) => Promise<boolean> | boolean;
  /** Opens a sticker of this pack again in the editor ("Bearbeiten"). */
  onAdjustSticker: (packIdentifier: string, sticker: StickerItemInfo, sound?: boolean) => void;
  /** Leaves the action mode and the full-screen view. */
  onDone: () => void;
}

/**
 * Actions of the pack detail view on one or more stickers: Teilen, Kopieren/Verschieben,
 * Bearbeiten (editor), emoji tags and pack icon. Löschen stays in usePacksTab.
 */
/** Confirmation after "Kopieren" / "Verschieben". */
export function copyToast(count: number, packName: string, move: boolean): string {
  if (move) return count === 1 ? `In „${packName}“ verschoben` : `${count} Sticker in „${packName}“ verschoben`;
  return count === 1 ? `Kopie in „${packName}“ gespeichert` : `${count} Kopien in „${packName}“`;
}

export function useStickerActions({ pack, onRefresh, onSetTrayIcon, onAdjustSticker, onDone }: UseStickerActionsArgs) {
  const share = useShareSheet(pack);
  const [copying, setCopying] = useState<string[] | null>(null);
  const [editing, setEditing] = useState<StickerItemInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [soundUndo, setSoundUndo] = useState<{ uri: string; fileName: string; startedAt: number } | null>(null);
  useEffect(() => {
    if (!soundUndo) return;
    const id = setTimeout(() => setSoundUndo(null), UNDO_MS);
    return () => clearTimeout(id);
  }, [soundUndo]);

  const fail = (e: unknown) => share.toast(e instanceof Error && e.message ? e.message : 'Das hat nicht geklappt.');

  const shareStickers = (fileNames: string[]) => {
    const [first] = fileNames;
    if (first === undefined) return;
    share.open(fileNames.length === 1 ? { kind: 'sticker', fileName: first } : { kind: 'selection', fileNames });
  };

  /** Copies the stickers to `target`; with `move` they leave this pack afterwards. */
  const copyTo = async (target: StickerPackInfo, move = false) => {
    if (!copying || busy) return;
    setBusy(true);
    try {
      for (const file of copying) {
        // Moved stickers do not land in the "Mülleimer".
        if (move) await WaStickerBridge.moveStickerToPack(pack.identifier, file, target.identifier);
        else await WaStickerBridge.copyStickerToPack(pack.identifier, file, target.identifier);
      }
      haptic('add');
      await onRefresh();
      share.toast(copyToast(copying.length, target.name, move));
      setCopying(null);
      onDone();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  /** "Neues Pack" in the copy sheet: creates the pack, then copies or moves into it. */
  const copyToNew = async (name: string, move = false) => {
    if (!copying || busy) return;
    setBusy(true);
    let created: StickerPackInfo | undefined;
    try {
      const before = await WaStickerBridge.getPacks();
      const after = await WaStickerBridge.createPack(name, pack.animated);
      created = findNewPack(before, after, name, pack.animated);
      if (!created) throw new Error('Das neue Pack wurde nicht gefunden.');
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
    if (created) await copyTo(created, move);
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

  const makeTrayIconFor = async (sticker: StickerItemInfo) => {
    if (!(await onSetTrayIcon(pack.identifier, sticker.fileName))) return;
    haptic('success');
    share.toast('Ist jetzt das Pack-Symbol');
  };

  const makeTrayIcon = () => {
    if (!editing) return;
    void makeTrayIconFor(editing);
    setEditing(null);
    onDone();
  };

  const adjust = (sticker: StickerItemInfo, sound = false) => {
    onDone();
    onAdjustSticker(pack.identifier, sticker, sound);
  };

  const removeSound = async (sticker: StickerItemInfo) => {
    try {
      const uri = await WaStickerBridge.removeStickerSound(pack.identifier, sticker.fileName);
      if (!uri) throw new Error('Ton konnte nicht entfernt werden.');
      setSoundUndo({ uri, fileName: sticker.fileName, startedAt: Date.now() });
      await onRefresh();
    } catch (e) { fail(e); }
  };

  const undoSound = async () => {
    if (!soundUndo) return;
    setSoundUndo(null);
    try {
      if (!await WaStickerBridge.restoreRemovedStickerSound(pack.identifier, soundUndo.fileName, soundUndo.uri)) {
        throw new Error('Ton konnte nicht wiederhergestellt werden.');
      }
      await onRefresh();
    } catch (e) { fail(e); }
  };

  const soundMenu = (sticker: StickerItemInfo) => {
    onDone();
    showDialog({
      title: 'Ton',
      buttons: [
        { label: sticker.hasSound ? 'Ändern' : 'Hinzufügen', onPress: () => adjust(sticker, true) },
        ...(sticker.hasSound ? [{ label: 'Entfernen', kind: 'danger' as const, onPress: () => void removeSound(sticker) }] : []),
        { label: 'Abbrechen', kind: 'secondary' },
      ],
    });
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
    copyToNew,
    editing,
    startEdit: setEditing,
    cancelEdit: () => setEditing(null),
    saveEmojis,
    makeTrayIcon,
    makeTrayIconFor,
    adjust,
    soundMenu,
    soundUndo,
    undoSound,
    dismissSoundUndo: () => setSoundUndo(null),
    busy,
  };
}

export type StickerActions = ReturnType<typeof useStickerActions>;
