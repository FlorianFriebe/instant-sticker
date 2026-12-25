/** Which packs "Wohin damit?" shows and in which order: "Mit Platz", "Zuletzt", "Alle" or a search. */
import type { StickerPackInfo } from '../../types';
import { sortPacks } from '../PacksTab/packSort';
import { isPackFull } from './packLimits';

export type PackFilter = 'room' | 'recent' | 'all';

export const PACK_FILTERS: { id: PackFilter; label: string }[] = [
  { id: 'room', label: 'Mit Platz' },
  { id: 'recent', label: 'Zuletzt' },
  { id: 'all', label: 'Alle' },
];

interface PackFilterOptions {
  filter: PackFilter;
  /** Search text; looks through all packs whatever the filter says. */
  query: string;
  /** Suggested pack: first under "Mit Platz". */
  suggestedId: string | null;
  /** Pack that takes the sticker even when full, because the sticker is edited in place. */
  ownPackId: string | null;
}

export function filterPacks(
  packs: StickerPackInfo[],
  { filter, query, suggestedId, ownPackId }: PackFilterOptions
): StickerPackInfo[] {
  const text = query.trim().toLocaleLowerCase('de');
  if (text) return packs.filter((p) => p.name.toLocaleLowerCase('de').includes(text));
  if (filter === 'recent') return sortPacks(packs, 'recent');
  if (filter === 'all') return packs;
  const open = packs.filter((p) => !isPackFull(p) || p.identifier === ownPackId);
  const suggested = open.filter((p) => p.identifier === suggestedId);
  return [...suggested, ...open.filter((p) => p.identifier !== suggestedId)];
}
