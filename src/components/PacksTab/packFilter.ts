/** "Packs" filter row: which packs show (all, animated, still) and list or grid (pure, tested). */
import type { StickerPackInfo } from '../../types';

export type PackKind = 'all' | 'animated' | 'static';

export const PACK_KINDS: { id: PackKind; label: string }[] = [
  { id: 'all', label: 'Alle' },
  { id: 'animated', label: 'Animiert' },
  { id: 'static', label: 'Statisch' },
];

export function filterPacks(packs: StickerPackInfo[], kind: PackKind): StickerPackInfo[] {
  if (kind === 'all') return packs;
  return packs.filter((p) => p.animated === (kind === 'animated'));
}

/** Saved choice of the layout button; 'auto' = grid on wide windows, list on phones. */
export type PackLayoutChoice = 'auto' | 'list' | 'grid';

export function packLayoutFor(choice: PackLayoutChoice, wide: boolean): 'list' | 'grid' {
  if (choice === 'auto') return wide ? 'grid' : 'list';
  return choice;
}

/** Line shown when a filter leaves no pack. */
export function emptyFilterText(kind: PackKind): string {
  return kind === 'animated' ? 'Noch keine animierten Packs.' : 'Noch keine statischen Packs.';
}
