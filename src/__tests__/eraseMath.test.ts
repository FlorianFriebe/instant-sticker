/** "Stift → Radierer": whole lines or cut-out areas. */
import { describe, expect, it } from '@jest/globals';
import { eraseArea, strokesHitBy } from '../components/EditorScreen/look/eraseMath';
import type { PaintStroke } from '../types';

const line = (points: number[], width = 0.02): PaintStroke => ({ color: '#000000', width, points });
const horizontal = line([0.1, 0.5, 0.9, 0.5]);
const top = line([0.1, 0.1, 0.9, 0.1]);
// A short vertical eraser line through the middle.
const eraser = line([0.5, 0.4, 0.5, 0.6], 0.04);

describe('strokesHitBy', () => {
  it('finds only the lines the eraser touches', () => {
    expect(strokesHitBy([horizontal, top], eraser, 1)).toEqual([0]);
  });

  it('counts a line touched only by the eraser width', () => {
    const near = line([0.1, 0.62, 0.9, 0.62]);
    expect(strokesHitBy([near], eraser, 1)).toEqual([0]);
    const far = line([0.1, 0.7, 0.9, 0.7]);
    expect(strokesHitBy([far], eraser, 1)).toEqual([]);
  });

  it('measures in the picture, not in stretched 0..1 units', () => {
    // Tall picture (1:2): x units are half as long, so 0.05 in x is close.
    const beside = line([0.55, 0.1, 0.55, 0.9]);
    expect(strokesHitBy([beside], eraser, 1)).toEqual([]);
    expect(strokesHitBy([beside], eraser, 0.5)).toEqual([0]);
  });
});

describe('eraseArea', () => {
  it('cuts a line in two where the eraser went', () => {
    const out = eraseArea([horizontal, top], eraser, 1);
    expect(out).toHaveLength(3);
    const [left, right, untouched] = out;
    expect(untouched).toBe(top);
    // The gap is at least the eraser width plus the line width around x = 0.5.
    expect(Math.max(...left!.points.filter((_, i) => i % 2 === 0))).toBeLessThanOrEqual(0.5 - 0.03 + 1e-9);
    expect(Math.min(...right!.points.filter((_, i) => i % 2 === 0))).toBeGreaterThanOrEqual(0.5 + 0.03 - 1e-9);
    expect(left!.color).toBe('#000000');
  });

  it('removes a line that lies fully under the eraser', () => {
    const dot = line([0.5, 0.5, 0.51, 0.5]);
    expect(eraseArea([dot], eraser, 1)).toEqual([]);
  });

  it('keeps y coordinates in the picture units on wide pictures', () => {
    const out = eraseArea([line([0.1, 0.5, 0.9, 0.5])], eraser, 2);
    for (const s of out) s.points.forEach((v, i) => i % 2 === 1 && expect(v).toBeCloseTo(0.5));
  });
});
