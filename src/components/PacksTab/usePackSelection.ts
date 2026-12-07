import { useState } from 'react';
import { Alert } from 'react-native';
import { errorMessage } from '../../errorMessage';
import { haptic } from '../../motion';
import { BackLevels, useBackLayer } from '../../navigation';
import { PackBackupBridge } from '../../native/packBackup';
import { WaStickerBridge } from '../../native/waSticker';
import type { StickerPackInfo } from '../../types';
import { findNewPack, MAX_PACK_STICKERS, mergePlan, packsLabel, splitPlan, togglePack } from './packSelection';

interface UsePackSelectionArgs {
  packs: StickerPackInfo[];
  /** The tab is on screen; back only clears the selection then. */
  active: boolean;
  onDeletePack: (packIdentifier: string) => Promise<void> | void;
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
      Alert.alert(failTitle, errorMessage(e));
    } finally {
      setBusy(false);
    }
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
      Alert.alert('Zusammenführen geht nicht', plan.reason);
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
    Alert.alert(filling ? 'Pack auffüllen?' : 'Packs zusammenführen?', text, [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: filling ? 'Auffüllen' : 'Zusammenführen',
        onPress: () =>
          void run(async () => {
            const emptied = new Set(plan.emptied.map((p) => p.identifier));
            for (const m of plan.moves) {
              await WaStickerBridge.copyStickerToPack(m.packId, m.fileName, plan.target.identifier);
              // Packs that stay give the sticker up; emptied packs are deleted as a whole below.
              if (!emptied.has(m.packId)) await WaStickerBridge.deleteSticker(m.packId, m.fileName);
            }
            for (const p of plan.emptied) await onDeletePack(p.identifier);
            await onRefresh();
            haptic('success');
            showToast(`Zusammengeführt in „${plan.target.name}“`);
            clear();
          }, 'Zusammenführen fehlgeschlagen'),
      },
    ]);
  };

  /** "Aufteilen" in the pack menu: the back half moves into a new pack. */
  const split = (pack: StickerPackInfo) => {
    const plan = splitPlan(
      pack,
      packs.map((p) => p.name)
    );
    if (!plan.ok) {
      Alert.alert('Aufteilen geht nicht', plan.reason);
      return;
    }
    const kept = pack.realStickerCount - plan.fileNames.length;
    Alert.alert(
      'Pack aufteilen?',
      `${kept} Sticker bleiben in „${pack.name}“, die hinteren ${plan.fileNames.length} kommen in das neue Pack „${plan.name}“.`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Aufteilen',
          onPress: () =>
            void run(async () => {
              const after = await WaStickerBridge.createPack(plan.name, pack.animated);
              const created = findNewPack(packs, after, plan.name, pack.animated);
              if (!created) throw new Error('Das neue Pack wurde nicht gefunden.');
              for (const file of plan.fileNames) {
                await WaStickerBridge.copyStickerToPack(pack.identifier, file, created.identifier);
                await WaStickerBridge.deleteSticker(pack.identifier, file);
              }
              await onRefresh();
              haptic('success');
              showToast(`Aufgeteilt, neues Pack „${plan.name}“`);
            }, 'Aufteilen fehlgeschlagen'),
        },
      ]
    );
  };

  const remove = () => {
    const chosen = packs.filter((p) => selected.includes(p.identifier));
    const stickers = chosen.reduce((sum, p) => sum + p.realStickerCount, 0);
    Alert.alert(
      `${packsLabel(chosen.length)} löschen?`,
      stickers > 0
        ? `Die Packs mit zusammen ${stickers} Stickern dauerhaft entfernen?`
        : 'Die Packs dauerhaft entfernen?',
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Löschen',
          style: 'destructive',
          onPress: () =>
            void run(async () => {
              for (const p of chosen) await onDeletePack(p.identifier);
              clear();
            }, 'Löschen fehlgeschlagen'),
        },
      ]
    );
  };

  /** Replaces the whole selection (drag-select). */
  const set = (next: string[]) => setIds(next);
  return { selected, selecting, busy, start, toggle, set, clear, share, backup, merge, split, remove };
}

