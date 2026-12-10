/** Rows for the emoji and picture grids in the editor. */
import { describe, expect, it } from '@jest/globals';
import { cellsPerRow, toRows } from '../components/EditorScreen/text/gridRows';

describe('gridRows', () => {
  it('fits whole cells into the width', () => {
    expect(cellsPerRow(358, 44)).toBe(8);
    expect(cellsPerRow(358, 54, 4)).toBe(6);
    expect(cellsPerRow(0, 44)).toBe(1);
    expect(cellsPerRow(30, 44)).toBe(1);
  });

  it('cuts a list into rows', () => {
    expect(toRows([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(toRows([], 3)).toEqual([]);
    expect(toRows([1, 2], 0)).toEqual([[1], [2]]);
  });
});
