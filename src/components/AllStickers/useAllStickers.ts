/** State of "Alle Sticker": search, filter, selection, favourites and copying into another pack. */
import { useEffect, useRef, useState } from 'react';
import { haptic } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import type { StickerDuplicateGroup, StickerPackInfo } from '../../types';
import { copyToast } from '../PacksTab/useStickerActions';
import { showError, showInfo } from '../ui/appDialog';
import { allStickers, copyTargets, resolveDuplicateGroups, visibleStickers, type DuplicateStickerGroup, type StickerFilter } from './allStickers';
import { toggleFavoriteKeys, useStickerMarks } from './stickerMarks';

interface Args {
  packs: StickerPackInfo[];
  onRefresh: () => Promise<void> | void;
  showToast: (message: string) => void;
}

export function useAllStickers({ packs, onRefresh, showToast }: Args) {
  const marks = useStickerMarks();
  const [query, setQuery] = useState('');
  const [requestedFilter, setRequestedFilter] = useState<StickerFilter>('all');
  const [duplicates, setDuplicates] = useState<StickerDuplicateGroup[]>([]);
  const deleting = useRef(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [copyOpen, setCopyOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    WaStickerBridge.findDuplicateStickers().then((groups) => {
      if (active) setDuplicates(groups);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [packs]);

  const groups = resolveDuplicateGroups(duplicates, allStickers(packs));
  const hasDuplicates = groups.length > 0;
  const filter = requestedFilter === 'duplicates' && !hasDuplicates ? 'all' : requestedFilter;
  if (filter !== requestedFilter) setRequestedFilter(filter);
  const shown = visibleStickers(packs, query, filter, marks.favorites, marks.recent);
  const visibleKeys = new Set(shown.map((e) => e.key));
  const visibleGroups = query.trim() ? groups.filter((g) => g.members.some((e) => visibleKeys.has(e.key))) : groups;
  const chosen = shown.filter((e) => selected.includes(e.key));
  const targets = copyTargets(chosen, packs);

  const toggle = (key: string) =>
    setSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  const startCopy = () => {
    if (targets === null) {
      showInfo('Animiert und Statisch getrennt', 'WhatsApp hält animierte und statische Sticker in eigenen Packs. Wähl nur eine Sorte aus.');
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

  const removeCopies = async (group: DuplicateStickerGroup, keep: string) => {
    if (busy || deleting.current || !group.members.some((entry) => entry.key === keep)) return;
    deleting.current = true;
    setBusy(true);
    const removed = new Set<string>();
    try {
      for (const { key, pack, sticker } of group.members) {
        if (key === keep) continue;
        await WaStickerBridge.deleteSticker(pack.identifier, sticker.fileName);
        removed.add(key);
      }
      showToast(removed.size === 1 ? 'Eine Kopie liegt im Mülleimer.' : `${removed.size} Kopien liegen im Mülleimer.`);
    } catch (e) {
      showError('Kopien konnten nicht gelöscht werden', e);
    } finally {
      setDuplicates((current) => current.map((keys) => keys.filter((key) => !removed.has(key))));
      try {
        await onRefresh();
      } catch (e) {
        showError('Packs konnten nicht aktualisiert werden', e);
      } finally {
        deleting.current = false;
        setBusy(false);
      }
    }
  };

  return {
    query,
    setQuery,
    filter,
    setFilter: (next: StickerFilter) => {
      setRequestedFilter(next);
      setSelected([]);
    },
    hasDuplicates,
    groups: visibleGroups,
    removeCopies,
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
