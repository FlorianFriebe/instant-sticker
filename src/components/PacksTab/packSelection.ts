/** Pure helpers for selecting several packs and for the list's card positions. */
import type { StickerPackInfo } from '../../types';

/** WhatsApp allows at most 30 stickers per pack. */
export const MAX_PACK_STICKERS = 30;

/** Adds or removes a pack from the selection, keeping the order of selecting. */
export function togglePack(selected: string[], id: string): string[] {
  return selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id];
}

/** Top and height of one card in the list's content. */
export interface RowLayout {
  y: number;
  height: number;
}

/**
 * Index of the card at content height `y`: the card under it, or the nearest one
 * when `y` is in a gap or past either end. null when there are no cards.
 */
export function rowIndexAt(y: number, rows: readonly RowLayout[]): number | null {
  let best: number | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  rows.forEach((r, i) => {
    const dist = y < r.y ? r.y - y : y > r.y + r.height ? y - (r.y + r.height) : 0;
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  });
  return best;
}

/** "1 Pack" / "3 Packs". */
export function packsLabel(n: number): string {
  return n === 1 ? '1 Pack' : `${n} Packs`;
}

/** One sticker that moves into the target pack when packs are merged. */
export interface MergeMove {
  packId: string;
  fileName: string;
}

export type MergePlan =
  | { ok: true; target: StickerPackInfo; sources: StickerPackInfo[]; moves: MergeMove[] }
  | { ok: false; reason: string };

/**
 * "Zusammenführen": all stickers of the selected packs go into the fullest of them,
 * the others are deleted afterwards. Only for packs of one kind and at most 30 stickers.
 */
export function mergePlan(packs: StickerPackInfo[], ids: string[]): MergePlan {
  const chosen = ids
    .map((id) => packs.find((p) => p.identifier === id))
    .filter((p): p is StickerPackInfo => p != null);
  const first = chosen[0];
  if (!first || chosen.length < 2) return { ok: false, reason: 'Wähle mindestens zwei Packs aus.' };
  if (chosen.some((p) => p.animated !== first.animated)) {
    return { ok: false, reason: 'Animierte und statische Packs lassen sich nicht zusammenführen.' };
  }
  const total = chosen.reduce((sum, p) => sum + p.realStickerCount, 0);
  if (total > MAX_PACK_STICKERS) {
    return {
      ok: false,
      reason: `Zusammen sind es ${total} Sticker, in ein Pack passen höchstens ${MAX_PACK_STICKERS}.`,
    };
  }
  const target = chosen.reduce((best, p) => (p.realStickerCount > best.realStickerCount ? p : best), first);
  const sources = chosen.filter((p) => p !== target);
  const moves = sources.flatMap((p) =>
    p.stickers.filter((s) => !s.isPlaceholder).map((s) => ({ packId: p.identifier, fileName: s.fileName }))
  );
  return { ok: true, target, sources, moves };
}
