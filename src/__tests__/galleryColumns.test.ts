import { describe, expect, it } from '@jest/globals';
import { Dimensions } from 'react-native';
import {
  parseColumns,
  pinchSteps,
  tileSizeFor,
  TILE_GAP,
  CELL_PAD,
  GRID_INSET,
  zoomOffset,
  zoomRatio,
} from '../components/CreateTab/galleryLayout';

describe('gallery zoom', () => {
  it('finds the two grids a pinch is between', () => {
    expect(pinchSteps(1, 3)).toEqual({ lo: 3, hi: 2, p: 0 });
    expect(pinchSteps(zoomRatio(3, 4), 3)).toEqual({ lo: 4, hi: 5, p: 0 });
    const half = pinchSteps(Math.sqrt(zoomRatio(3, 4)), 3);
    expect(half.lo).toBe(3);
    expect(half.hi).toBe(4);
    expect(half.p).toBeCloseTo(0.5);
  });

  it('goes through several grids on a wide pinch', () => {
    const s = pinchSteps(zoomRatio(3, 5) * 0.999, 3);
    expect(s.lo).toBe(5);
    expect(s.hi).toBe(6);
    expect(pinchSteps(zoomRatio(3, 2) * 1.5, 3)).toEqual({ lo: 2, hi: 2, p: 0 });
    expect(pinchSteps(0.01, 3)).toEqual({ lo: 6, hi: 6, p: 0 });
  });

  it('keeps the photo under the fingers at their height', () => {
    const top = 100;
    const pitch3 = tileSizeFor(3) + TILE_GAP;
    const pitch4 = tileSizeFor(4) + TILE_GAP;
    const scrollY = top + pitch3 * 10;
    // Fingers on the middle of the 2nd tile of the row at the top of the view (index 31).
    const fx = 16 + pitch3 * 1.5;
    const fy = pitch3 / 2;
    const offset = zoomOffset(3, 4, fx, fy, scrollY, top, 500);
    // Index 31 sits in row 7 of the 4-column grid; its middle ends up at fy again.
    expect(Math.abs(top + 7 * pitch4 - offset + pitch4 / 2 - fy)).toBeLessThan(1);
  });

  it('keeps the header in view when the fingers are on it', () => {
    expect(zoomOffset(3, 2, 100, 50, 0, 100, 50)).toBe(0);
    expect(zoomOffset(3, 2, 100, 50, 30, 100, 50)).toBe(30);
  });

  it('lines the tiles up inside equal list cells', () => {
    const width = Dimensions.get('window').width;
    for (const columns of [2, 3, 6]) {
      const cell = (width - 2 * GRID_INSET) / columns;
      const tile = tileSizeFor(columns);
      expect(cell - 2 * CELL_PAD - tile).toBeGreaterThanOrEqual(0);
      expect(cell - 2 * CELL_PAD - tile).toBeLessThan(1);
      expect(GRID_INSET + CELL_PAD).toBe(16);
    }
  });

  it('reads the saved value', () => {
    expect(parseColumns('5')).toBe(5);
    expect(parseColumns(null)).toBe(3);
    expect(parseColumns('9')).toBe(3);
  });
});
