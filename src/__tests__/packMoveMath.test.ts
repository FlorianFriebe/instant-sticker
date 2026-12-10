/** "Auf ein Pack ziehen": targets, tray rows and pages, hit tests. */
import { describe, expect, it } from '@jest/globals';
import { gridIndexAt, moveTargets, snapTrayRows, traySlotAt, trayPages } from '../components/PacksTab/packMoveMath';
import type { StickerPackInfo } from '../types';

const pack = (id: string, animated: boolean, count: number) =>
  ({ identifier: id, animated, realStickerCount: count }) as StickerPackInfo;

describe('moveTargets', () => {
  it('lists the other packs and greys out wrong kind or full ones', () => {
    const from = pack('a', false, 10);
    const t = moveTargets([from, pack('b', false, 28), pack('c', true, 1), pack('d', false, 29)], from, 2);
    expect(t.map((x) => [x.pack.identifier, x.ok])).toEqual([
      ['b', true],
      ['c', false],
      ['d', false],
    ]);
  });
});

describe('snapTrayRows', () => {
  it('snaps past half a row and clamps to 1..3', () => {
    expect(snapTrayRows(1, -40, 100, 0, 800)).toBe(1);
    expect(snapTrayRows(1, -60, 100, 0, 800)).toBe(2);
    expect(snapTrayRows(1, -260, 100, 0, 800)).toBe(3);
    expect(snapTrayRows(3, 400, 100, 0, 800)).toBe(1);
  });
  it('a flick moves one step', () => {
    expect(snapTrayRows(1, -10, 100, -1200, 800)).toBe(2);
    expect(snapTrayRows(2, 10, 100, 1200, 800)).toBe(1);
    expect(snapTrayRows(3, -10, 100, -1200, 800)).toBe(3);
  });
});

describe('trayPages', () => {
  it('counts "+ Neu" as the first place', () => {
    expect(trayPages(5, 6, 1)).toBe(1);
    expect(trayPages(6, 6, 1)).toBe(2);
    expect(trayPages(17, 6, 3)).toBe(1);
  });
});

describe('traySlotAt', () => {
  const l = { left: 20, top: 500, pageWidth: 300, cellWidth: 50, cellHeight: 70, cols: 6, rows: 2, scrollX: 0 };
  it('finds the slot on the visible page', () => {
    expect(traySlotAt(25, 510, l)).toBe(0);
    expect(traySlotAt(130, 580, l)).toBe(8);
    expect(traySlotAt(25, 650, l)).toBeNull();
  });
  it('follows the paging', () => {
    expect(traySlotAt(25, 510, { ...l, scrollX: 300 })).toBe(12);
  });
});

describe('gridIndexAt', () => {
  it('finds the tile and ignores the gaps', () => {
    expect(gridIndexAt(10, 10, 4, 80, 8)).toBe(0);
    expect(gridIndexAt(100, 100, 4, 80, 8)).toBe(5);
    expect(gridIndexAt(84, 10, 4, 80, 8)).toBeNull();
    expect(gridIndexAt(400, 10, 4, 80, 8)).toBeNull();
  });
});
