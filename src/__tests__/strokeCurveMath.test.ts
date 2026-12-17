/** Curve geometry used by the pen preview and the Kotlin renderer. */
import { describe, expect, it } from '@jest/globals';
import { dampPoint, smoothPath } from '../components/CropCanvas/strokeCurveMath';

describe('stroke curves', () => {
  it('leaves the first point and damps later points', () => {
    expect(dampPoint([], 10, 4)).toEqual([10, 4]);
    expect(dampPoint([0, 0], 10, 20)).toEqual([6.5, 13]);
  });
  it('uses quadratic midpoint segments and retains the end point', () => {
    expect(smoothPath([])).toBe('');
    expect(smoothPath([0, 0, 4, 8])).toBe('M 0 0 L 4 8');
    expect(smoothPath([0, 0, 4, 8, 8, 0])).toBe('M 0 0 Q 4 8 6 4 L 8 0');
  });
});
