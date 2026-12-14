/** State of "Alle Sticker": search, filter, selection, favourites and copying into another pack. */
import { useState } from 'react';
import { haptic } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import type { StickerPackInfo } from '../../types';
import { copyToast } from '../PacksTab/useStickerActions';
import { showError, showInfo } from '../ui/appDialog';
import { copyTargets, visibleStickers, type StickerFilter } from './allStickers';
import { toggleFavoriteKeys, useStickerMarks } from './stickerMarks';

interface Args {
  packs: StickerPackInfo[];
  onRefresh: () => Promise<void> | void;
  showToast: (message: string) => void;
}

export function useAllStickers({ packs, onRefresh, showToast }: Args) {
  const marks = useStickerMarks();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<StickerFilter>('all');
  const [selected, setSelected] = useState<string[]>([]);
  const [copyOpen, setCopyOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const shown = visibleStickers(packs, query, filter, marks.favorites, marks.recent);
  const chosen = shown.filter((e) => selected.includes(e.key));
  const targets = copyTargets(chosen, packs);

  const toggle = (key: string) =>
    setSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  const startCopy = () => {
    if (targets === null) {
      showInfo('GIFs und Bilder getrennt', 'WhatsApp hält animierte und stehende Sticker in eigenen Packs. Wähl nur eine Sorte aus.');
      return;
    }
    setCopyOpen(true);
  };

  const copyTo = async (target: StickerPackInfo) => {
    if (busy) return;
    setBusy(true);
    try {
      for (const e of chosen) {
        // Each copy is its own file: changing it later leaves the other packs alone.
        await WaStickerBridge.copyStickerToPack(e.pack.identifier, e.sticker.fileName, target.identifier);
      }
      haptic('add');
      await onRefresh();
      showToast(copyToast(chosen.length, target.name, false));
      setCopyOpen(false);
      setSelected([]);
    } catch (e) {
      showError('Kopieren fehlgeschlagen', e);
    } finally {
      setBusy(false);
    }
  };

  return {
    query,
    setQuery,
    filter,
    setFilter,
    shown,
    favorites: marks.favorites,
    selected,
    selecting: selected.length > 0,
    toggle,
    clear: () => setSelected([]),
    favorite: () => toggleFavoriteKeys(chosen.map((e) => e.key)),
    allFavorite: chosen.length > 0 && chosen.every((e) => marks.favorites.includes(e.key)),
    count: chosen.length,
    targets: targets ?? [],
    copyOpen,
    startCopy,
    closeCopy: () => setCopyOpen(false),
    copyTo,
    busy,
  };
}
