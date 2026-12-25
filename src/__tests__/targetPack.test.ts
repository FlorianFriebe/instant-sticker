/** Rule for the suggested pack (#422). */
import { describe, expect, it } from '@jest/globals';
import { lastUsedPack, targetPack } from '../components/PreviewExportModal/targetPack';
import type { StickerItemInfo, StickerPackInfo } from '../types';

function pack(name: string, count: number, usedAt = 0, animated = true): StickerPackInfo {
  return {
    identifier: name,
    name,
    animated,
    realStickerCount: count,
    stickers: count > 0 ? [{ fileName: `${name}.webp`, createdAt: usedAt, isPlaceholder: false } as StickerItemInfo] : [],
  } as StickerPackInfo;
}
const pick = (packs: StickerPackInfo[], options: Partial<Parameters<typeof targetPack>[1]> = {}) =>
  targetPack(packs, { animated: true, ...options })?.name;

describe('targetPack', () => {
  it('takes the pack the sticker was started from', () => {
    expect(pick([pack('A', 3, 9), pack('B', 5, 1)], { preferredId: 'B' })).toBe('B');
  });

  it('goes on in the follow-up pack when the last used one is full', () => {
    expect(pick([pack('GIFs', 30, 9), pack('Leer', 0), pack('GIFs 2', 6, 1)])).toBe('GIFs 2');
  });

  it('skips full and missing numbers of a series', () => {
    const packs = [pack('GIFs', 30, 9), pack('GIFs 5', 4), pack('GIFs 2', 30), pack('GIFs 4', 8)];
    expect(pick(packs)).toBe('GIFs 4');
  });

  it('goes around a full pack that was tapped, not back to a lower number', () => {
    const packs = [pack('GIFs', 2, 1), pack('GIFs 2', 30, 5), pack('Memes', 7, 9)];
    expect(pick(packs, { preferredId: 'GIFs 2' })).toBe('Memes');
  });

  it('takes the emptiest pack when neither has room nor a follow-up', () => {
    expect(pick([pack('A', 30, 9), pack('B', 12, 2), pack('C', 4, 1)])).toBe('C');
  });

  it('ignores packs of the other kind', () => {
    const packs = [pack('Bilder', 1, 9, false), pack('GIFs', 30, 3)];
    expect(pick(packs, { preferredId: 'Bilder' })).toBeUndefined();
    expect(pick([])).toBeUndefined();
  });

  it('needs room for all copied stickers and never answers the source pack', () => {
    const packs = [pack('GIFs', 10, 9), pack('GIFs 2', 28, 5), pack('Memes', 20, 1)];
    expect(pick(packs, { preferredId: 'GIFs', excludeId: 'GIFs', count: 5 })).toBe('Memes');
    expect(pick(packs, { preferredId: 'GIFs', excludeId: 'GIFs', count: 2 })).toBe('GIFs 2');
  });

  it('knows the last used pack even when it is full', () => {
    expect(lastUsedPack([pack('A', 3, 1), pack('B', 30, 5)], true)?.name).toBe('B');
    expect(lastUsedPack([pack('A', 0), pack('B', 0)], true)?.name).toBe('A');
  });
});
