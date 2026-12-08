import { describe, expect, it } from '@jest/globals';
import { parseChoice } from '../app/appChoice';
import { fitGrid } from '../components/PacksTab/packGridMath';
import { lastEdited, sortPacks } from '../components/PacksTab/packSort';
import type { StickerPackInfo } from '../types';

const pack = (name: string, times: number[]): StickerPackInfo => ({
  identifier: name,
  name,
  animated: false,
  imageDataVersion: '1',
  addedToWhatsApp: false,
  realStickerCount: times.length,
  totalStickerCount: times.length,
  stickers: times.map((t, i) => ({
    fileName: `${name}${i}`,
    fileUri: '',
    emojis: [],
    isPlaceholder: false,
    sizeBytes: 1,
    createdAt: t,
  })),
});

describe('pack order', () => {
  const packs = [pack('Katzen', [5, 10]), pack('büro', [30]), pack('Urlaub', []), pack('Alt', [20])];

  it('puts the last edited pack first, empty packs last', () => {
    expect(sortPacks(packs, 'recent').map((p) => p.name)).toEqual(['büro', 'Alt', 'Katzen', 'Urlaub']);
    expect(lastEdited(pack('K', [5, 10]))).toBe(10);
  });

  it('keeps the stored order or sorts by name', () => {
    expect(sortPacks(packs, 'created')).toBe(packs);
    expect(sortPacks(packs, 'name').map((p) => p.name)).toEqual(['Alt', 'büro', 'Katzen', 'Urlaub']);
  });

  it('reads a saved choice', () => {
    expect(parseChoice('name', ['recent', 'name'] as const, 'recent')).toBe('name');
    expect(parseChoice('x', ['recent', 'name'] as const, 'recent')).toBe('recent');
    expect(parseChoice(null, ['recent', 'name'] as const, 'recent')).toBe('recent');
  });
});

describe('whole pack without scrolling', () => {
  it('fits 30 places as large as possible', () => {
    expect(fitGrid(852, 630, 8)).toEqual({ columns: 6, tile: 119 });
    expect(fitGrid(752, 1080, 8)).toEqual({ columns: 5, tile: 144 });
  });

  it('gives up when the tiles would get too small', () => {
    expect(fitGrid(358, 300, 8)).toBeNull();
  });
});
