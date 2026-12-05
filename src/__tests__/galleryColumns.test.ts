import { describe, expect, it } from '@jest/globals';
import {
  parseColumns,
  tileSizeFor,
  TILE_GAP,
  zoomPlan,
  zoomProgress,
  zoomRatio,
} from '../components/CreateTab/galleryLayout';

describe('gallery zoom', () => {
  it('measures how far the pinch has gone to the next grid', () => {
    expect(zoomProgress(1, 3, 4)).toBe(0);
    expect(zoomProgress(zoomRatio(3, 4), 3, 4)).toBeCloseTo(1);
    expect(zoomProgress(Math.sqrt(zoomRatio(3, 4)), 3, 4)).toBeCloseTo(0.5);
    expect(zoomProgress(0.2, 3, 4)).toBe(1);
    expect(zoomProgress(1.2, 3, 4)).toBe(0);
    expect(zoomProgress(zoomRatio(3, 2), 3, 2)).toBeCloseTo(1);
  });

  it('pins the first visible row and lands the new list there', () => {
    const top = 100;
    const pitch3 = tileSizeFor(3) + TILE_GAP;
    const pitch4 = tileSizeFor(4) + TILE_GAP;
    const scrollY = top + pitch3 * 10 + 20;
    const plan = zoomPlan(3, 4, scrollY, top, 700, 500);
    expect(plan.anchorY).toBe(-20);
    expect(plan.startIndex).toBe(28);
    expect(plan.offsetAfter).toBe(Math.round(top + 7 * pitch4 + 20));
    expect(plan.count % 4).toBe(0);
  });

  it('keeps the header in view at the top', () => {
    const plan = zoomPlan(3, 2, 0, 100, 700, 50);
    expect(plan.anchorY).toBe(100);
    expect(plan.startIndex).toBe(0);
    expect(plan.offsetAfter).toBe(0);
  });

  it('reads the saved value', () => {
    expect(parseColumns('5')).toBe(5);
    expect(parseColumns(null)).toBe(3);
    expect(parseColumns('9')).toBe(3);
  });
});
