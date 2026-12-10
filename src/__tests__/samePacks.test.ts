import { describe, expect, it } from '@jest/globals';
import { samePacks } from '../app/usePacks';
import type { StickerPackInfo } from '../types';

const pack = (id: string, count: number) => ({ identifier: id, stickers: Array.from({ length: count }, (_, i) => ({ fileName: `${i}.webp` })) }) as unknown as StickerPackInfo;

describe('samePacks', () => {
  it('sees an unchanged reload as the same list', () => {
    expect(samePacks([pack('a', 2)], [pack('a', 2)])).toBe(true);
  });
  it('sees a changed sticker count or order', () => {
    expect(samePacks([pack('a', 2)], [pack('a', 3)])).toBe(false);
    expect(samePacks([pack('a', 1), pack('b', 1)], [pack('b', 1), pack('a', 1)])).toBe(false);
    expect(samePacks([], [pack('a', 1)])).toBe(false);
  });
});
