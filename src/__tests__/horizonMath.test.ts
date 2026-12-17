/** Checks straightening against image aspect ratio and both line directions. */
import { describe, expect, it } from '@jest/globals';
import { horizonCorrection, rotateHorizonPoint } from '../components/EditorScreen/crop/horizonMath';

describe('horizon', () => {
  it('aligns either drawing direction to the horizontal', () => {
    const a = { x: 0.2, y: 0.3 };
    const b = { x: 0.8, y: 0.4 };
    expect(horizonCorrection(a, b, 100, 200, 'horizontal')).toBeCloseTo(-18.435);
    expect(horizonCorrection(b, a, 100, 200, 'horizontal')).toBeCloseTo(-18.435);
  });
  it('aligns a vertical line and rotates its endpoint around the picture center', () => {
    expect(horizonCorrection({ x: 0.5, y: 0.2 }, { x: 0.5, y: 0.8 }, 200, 200, 'vertical')).toBe(0);
    expect(rotateHorizonPoint({ x: 0.5, y: 0.5 }, 100, 200, 30, 90, 180)).toEqual({ x: 0.5, y: 0.5 });
  });
});
