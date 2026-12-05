import { useState } from 'react';
import { Alert } from 'react-native';
import { errorMessage } from '../../errorMessage';
import { haptic } from '../../motion';
import { BackLevels, useBackLayer } from '../../navigation';
import { PackBackupBridge } from '../../native/packBackup';
import { WaStickerBridge } from '../../native/waSticker';
import type { StickerPackInfo } from '../../types';
import { mergePlan, packsLabel, togglePack } from './packSelection';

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
    const others = plan.sources.map((p) => `„${p.name}“`).join(', ');
    Alert.alert(
      'Packs zusammenführen?',
      `Alle Sticker kommen in „${plan.target.name}“. Danach werden ${others} gelöscht.`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Zusammenführen',
          onPress: () =>
            void run(async () => {
              for (const m of plan.moves) {
                await WaStickerBridge.copyStickerToPack(m.packId, m.fileName, plan.target.identifier);
              }
              for (const p of plan.sources) await onDeletePack(p.identifier);
              await onRefresh();
              haptic('success');
              showToast(`Zusammengeführt in „${plan.target.name}“`);
              clear();
            }, 'Zusammenführen fehlgeschlagen'),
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
  return { selected, selecting, busy, start, toggle, set, clear, share, backup, merge, remove };
}

export type PackSelectionState = ReturnType<typeof usePackSelection>;
