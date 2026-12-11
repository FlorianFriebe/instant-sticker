/** "Auf ein Pack ziehen": targets, tray rows and pages, hit tests. */
import { describe, expect, it } from '@jest/globals';
import {
  gridIndexAt,
  liftedStackUris,
  liveTrayRows,
  maxTrayRows,
  moveTargets,
  snapTrayRows,
  trayMetrics,
  trayPages,
  traySlotAt,
} from '../components/PacksTab/packMoveMath';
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

describe('trayMetrics & maxTrayRows', () => {
  it('uses larger cells on tablets than on phones', () => {
    const phone = trayMetrics(false);
    const tablet = trayMetrics(true);
    expect(tablet.cellWidth).toBeGreaterThan(phone.cellWidth);
    expect(tablet.cellHeight).toBeGreaterThan(phone.cellHeight);
    expect(tablet.mosaic).toBeGreaterThan(phone.mosaic);
  });
  it('caps max rows to the rows actually needed (1 when all packs fit in one row)', () => {
    expect(maxTrayRows(0, 6)).toBe(1);
    expect(maxTrayRows(5, 6)).toBe(1);
    expect(maxTrayRows(6, 6)).toBe(2);
    expect(maxTrayRows(11, 6)).toBe(2);
    expect(maxTrayRows(12, 6)).toBe(3);
    expect(maxTrayRows(30, 6)).toBe(3);
  });
});

describe('snapTrayRows & liveTrayRows', () => {
  it('snaps past half a row and clamps to 1..maxRows', () => {
    expect(snapTrayRows(1, -40, 100, 0, 800)).toBe(1);
    expect(snapTrayRows(1, -60, 100, 0, 800)).toBe(2);
    expect(snapTrayRows(1, -260, 100, 0, 800)).toBe(3);
    expect(snapTrayRows(1, -260, 100, 0, 800, 2)).toBe(2);
    expect(snapTrayRows(3, 400, 100, 0, 800)).toBe(1);
  });
  it('a flick moves one step within maxRows', () => {
    expect(snapTrayRows(1, -10, 100, -1200, 800)).toBe(2);
    expect(snapTrayRows(2, 10, 100, 1200, 800)).toBe(1);
    expect(snapTrayRows(2, -10, 100, -1200, 800, 2)).toBe(2);
    expect(snapTrayRows(3, -10, 100, -1200, 800)).toBe(3);
  });
  it('computes live rows while dragging the handle', () => {
    expect(liveTrayRows(100, 100, 3)).toBe(1);
    expect(liveTrayRows(149, 100, 3)).toBe(1);
    expect(liveTrayRows(151, 100, 3)).toBe(2);
    expect(liveTrayRows(280, 100, 2)).toBe(2);
    expect(liveTrayRows(40, 100, 3)).toBe(1);
  });
});

describe('liftedStackUris', () => {
  const stickers = [
    { fileName: 'a.webp', fileUri: 'file:///a.webp', stillUri: 'file:///still/a.webp', createdAt: 1 },
    { fileName: 'b.webp', fileUri: 'file:///b.webp', createdAt: 2 },
    { fileName: 'c.webp', fileUri: 'file:///c.webp', stillUri: 'file:///still/c.webp', createdAt: 3 },
    { fileName: 'd.webp', fileUri: 'file:///d.webp', createdAt: 4 },
  ];
  it('puts the grabbed sticker first, prefers stillUri, and caps the fan at 3', () => {
    expect(liftedStackUris(stickers, ['a.webp', 'b.webp', 'c.webp', 'd.webp'], 'c.webp')).toEqual([
      'file:///still/c.webp?v=3',
      'file:///still/a.webp?v=1',
      'file:///b.webp?v=2',
    ]);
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
