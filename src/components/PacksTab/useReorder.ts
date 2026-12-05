import { useState } from 'react';
import { haptic } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import type { StickerItemInfo } from '../../types';
import { moveBefore } from './reorderMath';

interface UseReorderArgs {
  packId: string;
  /** Real stickers in their current order. */
  stickers: StickerItemInfo[];
  onRefresh: () => Promise<void> | void;
  /** Leaves the action mode once the stickers moved. */
  onDone: () => void;
}

/**
 * "Sortieren": after picking stickers in the action mode, the next tap on a
 * sticker puts them in front of it ("Ans Ende" puts them last).
 */
export function useReorder({ packId, stickers, onRefresh, onDone }: UseReorderArgs) {
  const [moving, setMoving] = useState<string[] | null>(null);

  const place = async (target: string | null) => {
    if (!moving) return;
    const order = stickers.map((s) => s.fileName);
    const next = moveBefore(order, moving, target);
    setMoving(null);
    if (next.join('/') === order.join('/')) return;
    try {
      await WaStickerBridge.reorderStickers(packId, next);
      haptic('snap');
      await onRefresh();
      onDone();
    } catch {
      // Outside Android: nothing to sort.
    }
  };

  return {
    placing: moving !== null,
    start: (fileNames: string[]) => {
      if (fileNames.length > 0) setMoving(fileNames);
    },
    cancel: () => setMoving(null),
    /** Tap on a sticker while placing. */
    placeBefore: (sticker: StickerItemInfo) => place(sticker.fileName),
    placeAtEnd: () => place(null),
  };
}
