import { describe, expect, it } from '@jest/globals';
import {
  allStickers,
  copyTargets,
  parseKeys,
  pushRecent,
  RECENT_MAX,
  resolveDuplicateGroups,
  toggleFavorites,
  visibleStickers,
} from '../components/AllStickers/allStickers';
import type { StickerPackInfo } from '../types';

const sticker = (fileName: string, createdAt: number, emojis: string[] = ['😂'], isPlaceholder = false) => ({
  fileName,
  fileUri: `file:///${fileName}`,
  emojis,
  isPlaceholder,
  sizeBytes: 1,
  createdAt,
});

const pack = (identifier: string, animated: boolean, stickers: ReturnType<typeof sticker>[]): StickerPackInfo => ({
  identifier,
  name: identifier,
  animated,
  imageDataVersion: '1',
  addedToWhatsApp: false,
  realStickerCount: stickers.length,
  totalStickerCount: stickers.length,
  stickers,
});

const packs = [
  pack('bilder', false, [sticker('a.webp', 1, ['😴']), sticker('p.webp', 9, ['😂'], true)]),
  pack('gifs', true, [sticker('b.webp', 3, ['🔥']), sticker('c.webp', 2, ['😂'])]),
];

describe('all stickers', () => {
  it('lists every real sticker, newest first', () => {
    expect(allStickers(packs).map((e) => e.key)).toEqual(['gifs/b.webp', 'gifs/c.webp', 'bilder/a.webp']);
  });

  it('filters by kind, favourites and recent use', () => {
    expect(visibleStickers(packs, '', 'animated', [], []).map((e) => e.key)).toEqual(['gifs/b.webp', 'gifs/c.webp']);
    expect(visibleStickers(packs, '', 'static', [], []).map((e) => e.key)).toEqual(['bilder/a.webp']);
    expect(visibleStickers(packs, '', 'favorites', ['bilder/a.webp', 'weg/x.webp'], []).map((e) => e.key)).toEqual([
      'bilder/a.webp',
    ]);
    expect(visibleStickers(packs, '', 'recent', [], ['gifs/c.webp', 'bilder/a.webp']).map((e) => e.key)).toEqual([
      'gifs/c.webp',
      'bilder/a.webp',
    ]);
  });

  it('searches by emoji', () => {
    expect(visibleStickers(packs, '🔥', 'all', [], []).map((e) => e.key)).toEqual(['gifs/b.webp']);
  });

  it('orders duplicates by group size and the earliest copy within each group', () => {
    const entries = allStickers(packs);
    expect(resolveDuplicateGroups([['gifs/b.webp', 'bilder/a.webp', 'gifs/c.webp'], ['gone', 'gifs/b.webp']], entries)
      .map((group) => group.members.map((entry) => entry.key)))
      .toEqual([['bilder/a.webp', 'gifs/c.webp', 'gifs/b.webp']]);
  });

  it('toggles favourites as a group', () => {
    expect(toggleFavorites(['x'], ['y', 'z'])).toEqual(['x', 'y', 'z']);
    expect(toggleFavorites(['x', 'y'], ['y', 'z'])).toEqual(['x', 'y', 'z']);
    expect(toggleFavorites(['x', 'y', 'z'], ['y', 'z'])).toEqual(['x']);
  });

  it('keeps recent short and without doubles', () => {
    expect(pushRecent(['a', 'b'], 'b')).toEqual(['b', 'a']);
    const long = Array.from({ length: RECENT_MAX }, (_, i) => `k${i}`);
    expect(pushRecent(long, 'neu')).toHaveLength(RECENT_MAX);
  });

  it('copies only into packs of the same kind', () => {
    const all = allStickers(packs);
    expect(copyTargets(all.filter((e) => e.pack.animated), packs)?.map((p) => p.identifier)).toEqual(['gifs']);
    expect(copyTargets(all, packs)).toBeNull();
  });

  it('reads saved keys safely', () => {
    expect(parseKeys('["a",1,"b"]')).toEqual(['a', 'b']);
    expect(parseKeys('kaputt')).toEqual([]);
    expect(parseKeys(null)).toEqual([]);
  });
});
