/** Verifies loupe placement near corners and its canvas-aligned threefold scale. */
import { describe, expect, it } from '@jest/globals';
import { magnifyBox, placeLoupe } from '../components/CropCanvas/loupeMath';

describe('crop loupe', () => {
  const viewport = { width: 300, height: 380 };
  it('places the loupe above a low touch and clamps at the right edge', () => {
    const topRight = placeLoupe({ x: 293, y: 210 }, viewport, 100);
    expect(topRight.y + 100).toBeLessThan(210);
    expect(topRight.x + 100).toBeLessThanOrEqual(300);
  });
  it('moves below near the top and stays inside the left edge', () => {
    const bottomLeft = placeLoupe({ x: 2, y: 12 }, viewport, 100);
    expect(bottomLeft.y).toBeGreaterThan(12);
    expect(bottomLeft.x).toBeGreaterThanOrEqual(0);
  });
  it('scales offsets as well as dimensions', () => {
    expect(magnifyBox({ left: 4, top: 5, width: 40, height: 50 })).toEqual({
      left: 12, top: 15, width: 120, height: 150,
    });
  });
});
