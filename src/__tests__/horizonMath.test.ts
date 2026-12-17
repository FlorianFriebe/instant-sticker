/** Checks straightening against image aspect ratio and both line directions. */
import { describe, expect, it } from '@jest/globals';
import { horizonCorrection, horizonHit, rotateHorizonPoint, validHorizon } from '../components/EditorScreen/crop/horizonMath';

describe('horizon', () => {
  it('discards a line shorter than the minimum screen distance', () => {
    expect(validHorizon([], 400, 400, 24)).toBe(false);
    expect(validHorizon([{ x: 0.1, y: 0.5 }, { x: 0.15, y: 0.5 }], 400, 400, 24)).toBe(false);
    expect(validHorizon([{ x: 0.1, y: 0.5 }, { x: 0.2, y: 0.5 }], 400, 400, 24)).toBe(true);
  });

  it('distinguishes endpoints, line and a new line', () => {
    const points = [{ x: 0.1, y: 0.5 }, { x: 0.9, y: 0.5 }];
    const hit = (x: number, y: number) => horizonHit(points, { x, y }, 400, 400, 48, 16);
    expect(hit(0.15, 0.5)).toBe('start');
    expect(hit(0.85, 0.5)).toBe('end');
    expect(hit(0.5, 0.53)).toBe('line');
    expect(hit(0.5, 0.2)).toBe('new');
    expect(horizonHit([], { x: 0.5, y: 0.2 }, 400, 400, 48, 16)).toBe('new');
  });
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
