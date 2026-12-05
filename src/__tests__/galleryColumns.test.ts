import { describe, expect, it } from '@jest/globals';
import {
  columnsAfterPinch,
  parseColumns,
  pinchScaleLimits,
  scrollAfterColumns,
  tileSizeFor,
  TILE_GAP,
} from '../components/CreateTab/galleryLayout';

describe('gallery columns', () => {
  it('settles on the count whose tiles are closest to the pinched size', () => {
    expect(columnsAfterPinch(3, 1)).toBe(3);
    expect(columnsAfterPinch(3, 0.75)).toBe(4);
    expect(columnsAfterPinch(3, 0.5)).toBe(6);
    expect(columnsAfterPinch(3, 1.5)).toBe(2);
    expect(columnsAfterPinch(3, 1.1)).toBe(3);
  });

  it('stays within 2 to 6', () => {
    expect(columnsAfterPinch(6, 0.2)).toBe(6);
    expect(columnsAfterPinch(2, 4)).toBe(2);
    expect(columnsAfterPinch(3, 0)).toBe(3);
  });

  it('limits the live scale to the smallest and largest tiles', () => {
    const [min, max] = pinchScaleLimits(3);
    expect(min).toBeCloseTo(tileSizeFor(6) / tileSizeFor(3));
    expect(max).toBeCloseTo(tileSizeFor(2) / tileSizeFor(3));
  });

  it('keeps the photo under the fingers at the same height', () => {
    const top = 100;
    const scrollY = 1000;
    const focalY = 300;
    const offset = scrollAfterColumns(3, 4, scrollY, focalY, top, 500);
    const pitch3 = tileSizeFor(3) + TILE_GAP;
    const pitch4 = tileSizeFor(4) + TILE_GAP;
    const row = Math.floor((scrollY + focalY - top) / pitch3);
    const before = top + row * pitch3 - scrollY;
    const after = top + Math.floor((row * 3) / 4) * pitch4 - offset;
    expect(Math.abs(after - before)).toBeLessThanOrEqual(1);
    expect(scrollAfterColumns(3, 2, 0, 10, top, 500)).toBe(0);
  });

  it('reads the saved value', () => {
    expect(parseColumns('5')).toBe(5);
    expect(parseColumns(null)).toBe(3);
    expect(parseColumns('9')).toBe(3);
  });
});
