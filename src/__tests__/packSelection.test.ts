import { describe, expect, it } from '@jest/globals';
import { mergePlan, packsLabel, rowIndexAt, togglePack } from '../components/PacksTab/packSelection';
import type { StickerPackInfo } from '../types';

function pack(id: string, count: number, animated = false): StickerPackInfo {
  return {
    identifier: id,
    name: `Pack ${id}`,
    animated,
    imageDataVersion: '1',
    addedToWhatsApp: false,
    realStickerCount: count,
    totalStickerCount: Math.max(3, count),
    stickers: Array.from({ length: count }, (_, i) => ({
      fileName: `${id}-${i}.webp`,
      fileUri: `file:///${id}-${i}.webp`,
      emojis: [],
      isPlaceholder: false,
      createdAt: 0,
      sizeBytes: 0,
    })),
  };
}

describe('packSelection', () => {
  it('toggles packs in the order they were picked', () => {
    expect(togglePack([], 'a')).toEqual(['a']);
    expect(togglePack(['a', 'b'], 'a')).toEqual(['b']);
    expect(togglePack(['b'], 'c')).toEqual(['b', 'c']);
  });

  it('labels the count', () => {
    expect(packsLabel(1)).toBe('1 Pack');
    expect(packsLabel(4)).toBe('4 Packs');
  });

  it('merges into the fullest pack', () => {
    const plan = mergePlan([pack('a', 3), pack('b', 10), pack('c', 2)], ['a', 'b', 'c']);
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(plan.target.identifier).toBe('b');
    expect(plan.sources.map((p) => p.identifier)).toEqual(['a', 'c']);
    expect(plan.moves).toHaveLength(5);
  });

  it('refuses more than 30 stickers, mixed kinds and a single pack', () => {
    expect(mergePlan([pack('a', 20), pack('b', 11)], ['a', 'b']).ok).toBe(false);
    expect(mergePlan([pack('a', 2), pack('b', 2, true)], ['a', 'b']).ok).toBe(false);
    expect(mergePlan([pack('a', 2)], ['a']).ok).toBe(false);
  });
});

describe('rowIndexAt', () => {
  const rows = [
    { y: 0, height: 100 },
    { y: 110, height: 100 },
    { y: 220, height: 100 },
  ];
  it('finds the card under the finger', () => {
    expect(rowIndexAt(50, rows)).toBe(0);
    expect(rowIndexAt(150, rows)).toBe(1);
    expect(rowIndexAt(319, rows)).toBe(2);
  });
  it('takes the nearest card in a gap or past the ends', () => {
    expect(rowIndexAt(104, rows)).toBe(0);
    expect(rowIndexAt(107, rows)).toBe(1);
    expect(rowIndexAt(-40, rows)).toBe(0);
    expect(rowIndexAt(900, rows)).toBe(2);
  });
  it('is null without cards', () => {
    expect(rowIndexAt(10, [])).toBeNull();
  });
});
