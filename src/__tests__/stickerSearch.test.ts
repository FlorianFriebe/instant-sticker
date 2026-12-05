import { describe, expect, it } from '@jest/globals';
import { searchStickers } from '../components/PacksTab/stickerSearch';
import type { StickerItemInfo, StickerPackInfo } from '../types';

const sticker = (fileName: string, emojis: string[], createdAt: number, isPlaceholder = false): StickerItemInfo => ({
  fileName,
  fileUri: `file:///${fileName}`,
  emojis,
  isPlaceholder,
  sizeBytes: 1,
  createdAt,
});

const pack = (identifier: string, name: string, stickers: StickerItemInfo[]): StickerPackInfo => ({
  identifier,
  name,
  animated: false,
  imageDataVersion: '1',
  addedToWhatsApp: false,
  realStickerCount: stickers.length,
  totalStickerCount: stickers.length,
  stickers,
});

const packs = [
  pack('a', 'Montag-Mood', [sticker('a1', ['😴'], 1), sticker('a2', ['😂'], 5), sticker('ph', ['😴'], 9, true)]),
  pack('b', 'Katzen', [sticker('b1', ['😂', '🔥'], 3)]),
];

describe('searchStickers', () => {
  it('finds by word for an emoji, newest first, without placeholders', () => {
    expect(searchStickers(packs, 'lol').map((h) => h.sticker.fileName)).toEqual(['a2', 'b1']);
    expect(searchStickers(packs, 'müde').map((h) => h.sticker.fileName)).toEqual(['a1']);
  });

  it('finds by emoji', () => {
    expect(searchStickers(packs, '🔥').map((h) => h.sticker.fileName)).toEqual(['b1']);
  });

  it('finds by pack name', () => {
    expect(searchStickers(packs, 'katz').map((h) => h.pack.identifier)).toEqual(['b']);
  });

  it('returns nothing for an empty query', () => {
    expect(searchStickers(packs, '  ')).toEqual([]);
  });
});
