import { useState } from 'react';
import { haptic } from '../../motion';
import { BackLevels, useBackLayer } from '../../navigation';
import { PackBackupBridge } from '../../native/packBackup';
import { WaStickerBridge } from '../../native/waSticker';
import type { StickerPackInfo } from '../../types';
import { MAX_PACK_STICKERS, mergePlan, packsLabel, togglePack } from './packSelection';
import { showDialog, showError, showInfo } from '../ui/appDialog';

interface UsePackSelectionArgs {
  packs: StickerPackInfo[];
  /** The tab is on screen; back only clears the selection then. */
  active: boolean;
  onDeletePack: (packIdentifier: string) => Promise<boolean> | boolean;
  onRefresh: () => Promise<void> | void;
  /** One pack selected: the normal share sheet of that pack. */
  onShareOne: (packIdentifier: string) => void;
  showToast: (message: string) => void;
}

/**
 * Several packs at once (long press on a card, or "Auswählen" in the pack menu): Teilen, Sichern,
 * Zusammenführen and Löschen. The selection ends by itself when it is empty.
 * Also "Aufteilen" of one pack from the pack menu.
 */
export function usePackSelection({ packs, active, onDeletePack, onRefresh, onShareOne, showToast }: UsePackSelectionArgs) {
  const [ids, setIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  // Packs that vanished (deleted elsewhere) drop out of the selection.
  const selected = ids.filter((id) => packs.some((p) => p.identifier === id));
  const selecting = selected.length > 0;
  const clear = () => setIds([]);
  useBackLayer(active && selecting, clear, BackLevels.mode);

  const start = (id: string) => {
    setIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };
  const toggle = (id: string) => setIds((prev) => togglePack(prev, id));

  const run = async (work: () => Promise<void>, failTitle: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await work();
    } catch (e) {
      showError(failTitle, e);
    } finally {
      setBusy(false);
    }
  };

  /** One after the other; false at the first pack that stays (its error is already on screen). */
  const deletePacks = async (chosen: StickerPackInfo[]): Promise<boolean> => {
    for (const p of chosen) {
      if (!(await onDeletePack(p.identifier))) return false;
    }
    return true;
  };

  const share = () => {
    const only = selected.length === 1 ? selected[0] : undefined;
    if (only) {
      onShareOne(only);
      clear();
      return;
    }
    void run(async () => {
      await PackBackupBridge.sharePacks(selected);
      clear();
    }, 'Teilen fehlgeschlagen');
  };

  const backup = () =>
    run(async () => {
      const saved = await PackBackupBridge.exportPacks(selected);
      if (saved > 0) {
        haptic('success');
        showToast(`${packsLabel(saved)} gesichert`);
        clear();
      }
    }, 'Sichern fehlgeschlagen');

  const merge = () => {
    const plan = mergePlan(packs, selected);
    if (!plan.ok) {
      showInfo('Zusammenführen geht nicht', plan.reason);
      return;
    }
    const filling = plan.left > 0;
    const gone = plan.emptied.map((p) => `„${p.name}“`).join(', ');
    const text = [
      filling
        ? `Es passen nur ${plan.moves.length} Sticker in „${plan.target.name}“ (höchstens ${MAX_PACK_STICKERS}). Die übrigen ${plan.left} bleiben, wo sie sind.`
        : `Alle Sticker kommen in „${plan.target.name}“.`,
      gone ? `Danach ${plan.emptied.length === 1 ? 'wird' : 'werden'} ${gone} gelöscht.` : '',
    ]
      .filter(Boolean)
      .join(' ');
    showDialog({
      title: filling ? 'Pack auffüllen?' : 'Packs zusammenführen?',
      message: text,
      buttons: [
        {
          label: filling ? 'Auffüllen' : 'Zusammenführen',
          onPress: () =>
            void run(async () => {
              const emptied = new Set(plan.emptied.map((p) => p.identifier));
              for (const m of plan.moves) {
                await WaStickerBridge.copyStickerToPack(m.packId, m.fileName, plan.target.identifier);
                // Packs that stay give the sticker up; emptied packs are deleted as a whole below.
                if (!emptied.has(m.packId)) await WaStickerBridge.deleteSticker(m.packId, m.fileName);
              }
              // A pack that could not be deleted has shown its error: no "Zusammengeführt" then.
              const removed = await deletePacks(plan.emptied);
              await onRefresh();
              if (!removed) return;
              haptic('success');
              showToast(`Zusammengeführt in „${plan.target.name}“`);
              clear();
            }, 'Zusammenführen fehlgeschlagen'),
        },
        { label: 'Abbrechen', kind: 'secondary' },
      ],
    });
  };

  // Asked in the app's own PackDeleteDialog; the packs go to the trash.
  const [deleteAsk, setDeleteAsk] = useState<StickerPackInfo[]>([]);
  const remove = () => setDeleteAsk(packs.filter((p) => selected.includes(p.identifier)));
  const cancelRemove = () => setDeleteAsk([]);
  const confirmRemove = () => {
    const chosen = deleteAsk;
    setDeleteAsk([]);
    void run(async () => {
      if (await deletePacks(chosen)) clear();
    }, 'Löschen fehlgeschlagen');
  };

  /** Replaces the whole selection (drag-select). */
  const set = (next: string[]) => setIds(next);
  return {
    selected,
    selecting,
    busy,
    start,
    toggle,
    set,
    clear,
    share,
    backup,
    merge,
    remove,
    deleteAsk,
    cancelRemove,
    confirmRemove,
  };
}

