/** Pure helpers for selecting several packs and for the list's card positions. */
import type { StickerPackInfo } from '../../types';
import { nextPackName } from '../PreviewExportModal/packLimits';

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
  | {
      ok: true;
      target: StickerPackInfo;
      sources: StickerPackInfo[];
      moves: MergeMove[];
      /** Source packs that end up empty and are deleted afterwards. */
      emptied: StickerPackInfo[];
      /** Stickers that did not fit and stay in their pack. */
      left: number;
    }
  | { ok: false; reason: string };

/** Real stickers of a pack, in pack order. */
function realStickers(p: StickerPackInfo) {
  return p.stickers.filter((s) => !s.isPlaceholder);
}

/**
 * "Zusammenführen": the stickers of the selected packs go into the fullest of them.
 * When not all of them fit (WhatsApp: at most 30), the target is filled up and the
 * rest stays where it is. Packs that end up empty are deleted. Only packs of one kind.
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
  const target = chosen.reduce((best, p) => (p.realStickerCount > best.realStickerCount ? p : best), first);
  const sources = chosen.filter((p) => p !== target);
  const free = Math.max(0, MAX_PACK_STICKERS - target.realStickerCount);
  if (free === 0) {
    return { ok: false, reason: `„${target.name}“ ist schon voll (${MAX_PACK_STICKERS} Sticker).` };
  }
  const all = sources.flatMap((p) => realStickers(p).map((s) => ({ packId: p.identifier, fileName: s.fileName })));
  const moves = all.slice(0, free);
  const rest = all.slice(free);
  const emptied = sources.filter((p) => !rest.some((m) => m.packId === p.identifier));
  return { ok: true, target, sources, moves, emptied, left: rest.length };
}

export type SplitPlan = { ok: true; name: string; fileNames: string[] } | { ok: false; reason: string };

/** "Aufteilen": the back half of a pack moves into a new pack "<Name> 2". */
export function splitPlan(pack: StickerPackInfo, existingNames: string[]): SplitPlan {
  const stickers = realStickers(pack);
  if (stickers.length < 2) return { ok: false, reason: 'Zum Aufteilen braucht das Pack mindestens zwei Sticker.' };
  const keep = Math.ceil(stickers.length / 2);
  return {
    ok: true,
    name: nextPackName(pack.name, existingNames),
    fileNames: stickers.slice(keep).map((s) => s.fileName),
  };
}

/** The pack that `createPack` just added: new identifier, given name and kind. */
export function findNewPack(
  before: StickerPackInfo[],
  after: StickerPackInfo[],
  name: string,
  animated: boolean
): StickerPackInfo | undefined {
  const old = new Set(before.map((p) => p.identifier));
  return after.find((p) => !old.has(p.identifier) && p.name === name && p.animated === animated);
}
