/** Pinch zoom in the phone pack grid: one column per step, within 3..6. */
import { describe, expect, it } from '@jest/globals';
import { pinchColumns } from '../components/PacksTab/packGridMath';

describe('pinchColumns', () => {
  it('spreading the fingers shows fewer, bigger stickers', () => {
    expect(pinchColumns(4, 1.3)).toBe(3);
    expect(pinchColumns(3, 2)).toBe(3);
  });
  it('pinching shows more, smaller stickers', () => {
    expect(pinchColumns(4, 0.7)).toBe(5);
    expect(pinchColumns(6, 0.5)).toBe(6);
  });
  it('keeps the grid for small moves', () => {
    expect(pinchColumns(4, 1.1)).toBe(4);
    expect(pinchColumns(4, 0.9)).toBe(4);
  });
});
