import { describe, expect, it } from '@jest/globals';
import { columnsAfterPinch, parseColumns } from '../components/CreateTab/galleryLayout';

describe('gallery columns', () => {
  it('pinching together shows more per row, apart fewer', () => {
    expect(columnsAfterPinch(3, 1)).toBe(3);
    expect(columnsAfterPinch(3, 0.75)).toBe(4);
    expect(columnsAfterPinch(3, 0.5)).toBe(6);
    expect(columnsAfterPinch(3, 1.3)).toBe(2);
  });

  it('stays within 2 to 6', () => {
    expect(columnsAfterPinch(6, 0.2)).toBe(6);
    expect(columnsAfterPinch(2, 4)).toBe(2);
    expect(columnsAfterPinch(3, 0)).toBe(3);
  });

  it('reads the saved value', () => {
    expect(parseColumns('5')).toBe(5);
    expect(parseColumns(null)).toBe(3);
    expect(parseColumns('9')).toBe(3);
  });
});
