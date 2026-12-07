/** Search over all stickers of all packs by their emojis and words. */
import { emojisForQuery, normalizeWord } from '../../emoji/emojiKeywords';
import type { StickerItemInfo, StickerPackInfo } from '../../types';

export interface StickerHit {
  pack: StickerPackInfo;
  sticker: StickerItemInfo;
}

/**
 * Stickers of all packs that fit `query`: by emoji tag (the emoji itself or a
 * word for it, e.g. "müde" → 😴) or by pack name. Newest first; placeholders never.
 */
export function searchStickers(packs: StickerPackInfo[], query: string): StickerHit[] {
  const q = normalizeWord(query);
  if (!q && !query.trim()) return [];
  const emojis = emojisForQuery(query);
  const hits: StickerHit[] = [];
  for (const pack of packs) {
    const nameHit = q.length > 0 && normalizeWord(pack.name).includes(q);
    for (const sticker of pack.stickers) {
      if (sticker.isPlaceholder) continue;
      if (nameHit || sticker.emojis.some((e) => emojis.includes(e))) hits.push({ pack, sticker });
    }
  }
  return hits.sort((a, b) => b.sticker.createdAt - a.sticker.createdAt);
}
