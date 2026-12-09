/** "Mülleimer": loads the deleted packs and stickers and puts them back or deletes them for good. */
import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { errorMessage } from '../../errorMessage';
import { WaStickerBridge } from '../../native/waSticker';
import type { StickerPackInfo, TrashItem } from '../../types';

export interface Trash {
  items: TrashItem[];
  reload: () => void;
  restore: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  empty: () => Promise<void>;
}

/**
 * [packs] changing (something was deleted, or the sync brought it back) reloads the trash.
 * [onRestored] gets the new pack list after "Zurückholen".
 */
export function useTrash(packs: StickerPackInfo[], active: boolean, onRestored: () => void): Trash {
  const [items, setItems] = useState<TrashItem[]>([]);

  const reload = useCallback(() => {
    WaStickerBridge.getTrash()
      .then(setItems)
      .catch(() => {
        // Outside Android there is no trash.
      });
  }, []);

  useEffect(() => {
    if (active) reload();
  }, [active, packs, reload]);

  const run = async (change: () => Promise<TrashItem[] | void>) => {
    try {
      const next = await change();
      if (next) setItems(next);
      else reload();
    } catch (e) {
      Alert.alert('Mülleimer', errorMessage(e));
    }
  };

  return {
    items,
    reload,
    restore: (id) =>
      run(async () => {
        await WaStickerBridge.restoreFromTrash(id);
        onRestored();
      }),
    remove: (id) => run(() => WaStickerBridge.deleteFromTrash(id)),
    empty: () => run(() => WaStickerBridge.emptyTrash()),
  };
}
