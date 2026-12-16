/** Rows for the emoji and picture grids in the editor. */
import { describe, expect, it } from '@jest/globals';
import { cellsPerRow, sectionRows, toRows } from '../components/EditorScreen/text/gridRows';
import { StickerGridLayout } from '../theme';

describe('gridRows', () => {
  it('fits whole cells into the width', () => {
    expect(cellsPerRow(358, 44)).toBe(8);
    expect(cellsPerRow(358, 54, 4)).toBe(6);
    expect(cellsPerRow(0, 44)).toBe(1);
    expect(cellsPerRow(30, 44)).toBe(1);
    // Keyboard-style emoji grid: 9 columns on a 358-wide phone.
    expect(cellsPerRow(358, StickerGridLayout.minCell)).toBe(9);
  });

  it('cuts a list into rows', () => {
    expect(toRows([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(toRows([], 3)).toEqual([]);
    expect(toRows([1, 2], 0)).toEqual([[1], [2]]);
  });

  it('puts sections one after another, each on a new row', () => {
    const { rows, firstRow } = sectionRows([
      { key: 'a', items: [1, 2, 3] },
      { key: 'empty', items: [] },
      { key: 'b', items: [4] },
    ], 2);
    expect(rows).toEqual([
      { section: 'a', items: [1, 2] },
      { section: 'a', items: [3] },
      { section: 'b', items: [4] },
    ]);
    expect(firstRow.get('a')).toBe(0);
    expect(firstRow.get('b')).toBe(2);
    expect(firstRow.has('empty')).toBe(false);
  });

  it('keeps a section with maxRows to that many rows, so "Zuletzt" never wraps (#280)', () => {
    const { rows, firstRow } = sectionRows([
      { key: 'recent', items: [1, 2, 3, 4, 5], maxRows: 1 },
      { key: 'b', items: [6] },
    ], 4);
    expect(rows).toEqual([
      { section: 'recent', items: [1, 2, 3, 4] },
      { section: 'b', items: [6] },
    ]);
    expect(firstRow.get('b')).toBe(1);
  });
});
