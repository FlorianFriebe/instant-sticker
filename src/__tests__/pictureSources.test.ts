import { describe, expect, it } from '@jest/globals';
import { ownStickerPictures } from '../components/EditorScreen/text/pictureSources';
import type { StickerItemInfo, StickerPackInfo } from '../types';

const sticker = (fileName: string, createdAt: number, isPlaceholder = false): StickerItemInfo => ({
  fileName,
  fileUri: `file:///s/${fileName}`,
  emojis: [],
  isPlaceholder,
  sizeBytes: 1,
  createdAt,
});

const pack = (identifier: string, stickers: StickerItemInfo[]): StickerPackInfo => ({
  identifier,
  name: identifier,
  animated: false,
  imageDataVersion: '1',
  addedToWhatsApp: false,
  realStickerCount: stickers.length,
  totalStickerCount: stickers.length,
  stickers,
});

describe('ownStickerPictures', () => {
  it('lists real stickers of all packs, newest first, each file once', () => {
    const list = ownStickerPictures([
      pack('a', [sticker('1.webp', 10), sticker('fill.webp', 99, true)]),
      pack('b', [sticker('2.webp', 30), sticker('1.webp', 10)]),
    ]);
    expect(list.map((p) => p.uri)).toEqual(['file:///s/2.webp', 'file:///s/1.webp']);
    expect(list[0]).toEqual({ key: 'b/2.webp', uri: 'file:///s/2.webp', thumb: 'file:///s/2.webp' });
  });

  it('is empty without packs', () => {
    expect(ownStickerPictures([])).toEqual([]);
  });
});
