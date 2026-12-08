/** Order of the pack list: last edited first (default), as created, or by name. */
import type { StickerPackInfo } from '../../types';

export type PackSort = 'recent' | 'created' | 'name';

export const PACK_SORTS: { id: PackSort; label: string }[] = [
  { id: 'recent', label: 'Zuletzt bearbeitet' },
  { id: 'created', label: 'Nach Erstellen' },
  { id: 'name', label: 'Alphabetisch' },
];

/** When a sticker was last added or changed in the pack (0 for an empty pack). */
export function lastEdited(pack: StickerPackInfo): number {
  let t = 0;
  for (const s of pack.stickers) if (!s.isPlaceholder && s.createdAt > t) t = s.createdAt;
  return t;
}

/** The packs in the chosen order; "created" keeps the stored order. Ties keep the stored order. */
export function sortPacks(packs: StickerPackInfo[], sort: PackSort): StickerPackInfo[] {
  if (sort === 'created') return packs;
  const indexed = packs.map((p, i) => ({ p, i }));
  indexed.sort((a, b) => {
    const d =
      sort === 'name'
        ? a.p.name.localeCompare(b.p.name, 'de', { sensitivity: 'base' })
        : lastEdited(b.p) - lastEdited(a.p);
    return d !== 0 ? d : a.i - b.i;
  });
  return indexed.map((x) => x.p);
}
