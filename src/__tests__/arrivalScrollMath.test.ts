/** The new sticker's tile is in view before it lands. */
import { describe, expect, it } from '@jest/globals';
import { arrivalScrollY } from '../components/PacksTab/arrivalScrollMath';

const phone = { columns: 4, tile: 86, gap: 6, gridTop: 210, viewport: 700, covered: 110 };

describe('arrivalScrollY', () => {
  it('leaves a page alone whose tile already shows', () => {
    expect(arrivalScrollY({ ...phone, index: 7 })).toBe(0);
  });

  it('brings a row further down just above the bottom bar', () => {
    const y = arrivalScrollY({ ...phone, index: 30 });
    const rowBottom = 210 + 7 * 92 + 86;
    expect(rowBottom - y).toBe(700 - 110 - 6);
  });

  it('ignores a sticker that is not in the grid and a page without a size', () => {
    expect(arrivalScrollY({ ...phone, index: -1 })).toBe(0);
    expect(arrivalScrollY({ ...phone, index: 30, viewport: 0 })).toBe(0);
  });
});
