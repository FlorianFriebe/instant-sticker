import { describe, expect, it } from '@jest/globals';
import {
  findNewPack,
  mergePlan,
  packIndexAt,
  packsLabel,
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

  it('finds the pack that was just created', () => {
    const before = [pack('a', 1)];
    const after = [pack('a', 1), { ...pack('n', 0), name: 'Neu' }];
    expect(findNewPack(before, after, 'Neu', false)?.identifier).toBe('n');
    expect(findNewPack(before, after, 'Neu', true)).toBeUndefined();
  });
});

describe('packIndexAt', () => {
  const ids = ['a', 'b', 'c'];
  const cardsIn = (columns: number) =>
    new Map(
      ids.map((id, i) => [
        id,
        { x: 16 + (i % columns) * 112, y: 12 + Math.floor(i / columns) * 112, width: 100, height: 100 },
      ])
    );

  it.each([
    ['phone list', 1, 50, 150],
    ['portrait tablet grid', 2, 150, 50],
    ['landscape tablet grid', 3, 150, 50],
  ] as const)('hits the second card in the %s', (_layout, columns, x, y) => {
    expect(packIndexAt(x, y, ids, cardsIn(columns))).toBe(1);
  });

  it.each([
    ['top padding', 50, 5],
    ['space between columns', 120, 50],
    ['space between rows', 50, 117],
    ['empty grid cell', 150, 150],
    ['trash below the grid', 50, 250],
  ] as const)('ignores %s', (_target, x, y) => {
    expect(packIndexAt(x, y, ids, cardsIn(2))).toBeNull();
  });

  it('ignores the trash below a scrolled phone list', () => {
    expect(packIndexAt(50, 100 + 260, ids, cardsIn(1))).toBeNull();
  });

  it('ignores unmeasured and removed cards', () => {
    const cards = cardsIn(2);
    cards.delete('b');
    expect(packIndexAt(150, 50, ids, cards)).toBeNull();
    expect(packIndexAt(50, 150, ['a', 'b'], cards)).toBeNull();
  });
});
