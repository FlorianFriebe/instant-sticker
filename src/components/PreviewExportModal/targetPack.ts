/** Which pack a sticker should go into: the started one, the last used, its follow-up, the emptiest. */
import type { StickerPackInfo } from '../../types';
import { lastEdited } from '../PacksTab/packSort';
import { MAX_STICKERS_PER_PACK } from './packLimits';

interface TargetPackOptions {
  /** Kind of the sticker; a pack holds only one kind. */
  animated: boolean;
  /** Pack the sticker was started from, or the full pack to find a way around. */
  preferredId?: string | null;
  /** Pack that must not be the answer (the one stickers are copied out of). */
  excludeId?: string;
  /** How many stickers need room. */
  count?: number;
}

/** "GIFs 2" → GIFs, 2; a name without a number counts as the first pack. */
function splitName(name: string): { base: string; n: number } {
  const m = /^(.*?)\s+(\d+)$/.exec(name.trim());
  return m ? { base: m[1] ?? '', n: Number(m[2]) } : { base: name.trim(), n: 1 };
}

/** Last used pack of this kind, full or not; the stored order decides while all are empty. */
export function lastUsedPack(packs: StickerPackInfo[], animated: boolean): StickerPackInfo | undefined {
  return packs
    .filter((p) => p.animated === animated)
    .reduce<StickerPackInfo | undefined>((best, p) => (!best || lastEdited(p) > lastEdited(best) ? p : best), undefined);
}

/** The pack to suggest, always one with enough room; undefined when a new one is needed. */
export function targetPack(
  packs: StickerPackInfo[],
  { animated, preferredId, excludeId, count = 1 }: TargetPackOptions
): StickerPackInfo | undefined {
  const open = packs.filter(
    (p) =>
      p.animated === animated && p.identifier !== excludeId && p.realStickerCount + count <= MAX_STICKERS_PER_PACK
  );
  /** The pack itself, else the next one of its series ("GIFs" → "GIFs 2"). */
  const orFollowUp = (pack: StickerPackInfo | undefined) => {
    if (!pack || open.includes(pack)) return pack;
    const { base, n } = splitName(pack.name);
    return open
      .map((p) => ({ p, ...splitName(p.name) }))
      .filter((c) => c.base === base && c.n > n)
      .sort((a, b) => a.n - b.n)[0]?.p;
  };
  const preferred = packs.find((p) => p.identifier === preferredId && p.animated === animated);
  return (
    orFollowUp(preferred) ??
    orFollowUp(lastUsedPack(packs, animated)) ??
    open.reduce<StickerPackInfo | undefined>(
      (best, p) => (!best || p.realStickerCount < best.realStickerCount ? p : best),
      undefined
    )
  );
}
