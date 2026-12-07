import { describe, expect, it } from '@jest/globals';
import {
  findNewPack,
  mergePlan,
  packsLabel,
  rowIndexAt,
  splitPlan,
  togglePack,
} from '../components/PacksTab/packSelection';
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
    expect(plan.emptied.map((p) => p.identifier)).toEqual(['a', 'c']);
    expect(plan.left).toBe(0);
  });

  it('fills the target up to 30 and keeps packs that still have stickers', () => {
    const plan = mergePlan([pack('a', 20), pack('b', 6), pack('c', 8)], ['a', 'b', 'c']);
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(plan.target.identifier).toBe('a');
    expect(plan.moves).toHaveLength(10);
    expect(plan.moves.filter((m) => m.packId === 'c').map((m) => m.fileName)).toEqual([
      'c-0.webp',
      'c-1.webp',
      'c-2.webp',
      'c-3.webp',
    ]);
    expect(plan.emptied.map((p) => p.identifier)).toEqual(['b']);
    expect(plan.left).toBe(4);
  });

  it('refuses a full target, mixed kinds and a single pack', () => {
    expect(mergePlan([pack('a', 30), pack('b', 1)], ['a', 'b']).ok).toBe(false);
    expect(mergePlan([pack('a', 2), pack('b', 2, true)], ['a', 'b']).ok).toBe(false);
    expect(mergePlan([pack('a', 2)], ['a']).ok).toBe(false);
  });

  it('splits off the back half into a new pack', () => {
    const plan = splitPlan(pack('a', 5), ['Pack a', 'Pack a 2']);
    expect(plan).toEqual({ ok: true, name: 'Pack a 3', fileNames: ['a-3.webp', 'a-4.webp'] });
    expect(splitPlan(pack('a', 1), []).ok).toBe(false);
  });

  it('finds the pack that was just created', () => {
    const before = [pack('a', 1)];
    const after = [pack('a', 1), { ...pack('n', 0), name: 'Neu' }];
    expect(findNewPack(before, after, 'Neu', false)?.identifier).toBe('n');
    expect(findNewPack(before, after, 'Neu', true)).toBeUndefined();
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
