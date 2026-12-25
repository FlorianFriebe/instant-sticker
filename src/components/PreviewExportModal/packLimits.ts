/** Pack limits when saving: is a pack full, and the name for the next pack. */
import type { StickerPackInfo } from '../../types';

/** WhatsApp allows at most 30 stickers per pack (StickerPackStore.MAX_STICKERS). */
export const MAX_STICKERS_PER_PACK = 30;

/** Longest pack name (StickerPackStore cuts longer ones, which would lose the number). */
const MAX_NAME = 32;

export const isPackFull = (pack: StickerPackInfo): boolean =>
  pack.realStickerCount >= MAX_STICKERS_PER_PACK;

/**
 * Name for the follow-up pack: "Montag-Mood" → "Montag-Mood 2",
 * "Montag-Mood 2" → "Montag-Mood 3", skipping names that already exist.
 */
export function nextPackName(name: string, existing: string[]): string {
  const m = /^(.*?)\s+(\d+)$/.exec(name.trim());
  const base = (m ? m[1] : undefined) ?? name.trim();
  let n = m ? Number(m[2]) + 1 : 2;
  const taken = new Set(existing.map((e) => e.trim()));
  const named = () => `${base.slice(0, MAX_NAME - 1 - String(n).length).trimEnd()} ${n}`;
  while (taken.has(named())) n += 1;
  return named();
}
