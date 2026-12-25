import { describe, expect, it } from '@jest/globals';
import {
  boxOf, centerOf, cutLabel, hitSubject, isInside, pendingStrokes, roundedPoints, subjectsOf, toggled,
} from '../components/EditorScreen/cutout/cutoutMath';
import type { CutoutSubject, SubjectCutoutResult } from '../types';

const square = (x: number, y: number, size: number): CutoutSubject => ({
  cutoutUri: `file://${x}-${y}.png`, x, y, width: size, height: size,
  contour: [x, y, x + size, y, x + size, y + size, x, y + size],
});
const found = (subjects?: CutoutSubject[]): SubjectCutoutResult => ({ cutoutUri: 'file://all.png', width: 100, height: 100, subjects });

describe('subjects', () => {
  it('treats a result from before single subjects as one that covers the picture', () => {
    expect(subjectsOf(null)).toEqual([]);
    expect(subjectsOf(found())).toEqual([{ cutoutUri: 'file://all.png', x: 0, y: 0, width: 1, height: 1, contour: [] }]);
    expect(subjectsOf(found([square(0, 0, 0.5)]))).toHaveLength(1);
  });

  it('finds the subject under a tap, the smaller one on top', () => {
    const subjects = [square(0.1, 0.1, 0.8), square(0.2, 0.2, 0.2)];
    expect(hitSubject(subjects, { x: 0.3, y: 0.3 })).toBe(1);
    expect(hitSubject(subjects, { x: 0.7, y: 0.7 })).toBe(0);
    expect(hitSubject(subjects, { x: 0.05, y: 0.5 })).toBe(-1);
  });

  it('follows the line, not the box', () => {
    const triangle = [0, 0, 1, 0, 0, 1];
    expect(isInside(triangle, { x: 0.2, y: 0.2 })).toBe(true);
    expect(isInside(triangle, { x: 0.8, y: 0.8 })).toBe(false);
    expect(isInside([], { x: 0.5, y: 0.5 })).toBe(false);
  });

  it('takes a subject in and out in a fixed order', () => {
    expect(toggled([0, 2], 1)).toEqual([0, 1, 2]);
    expect(toggled([0, 1, 2], 1)).toEqual([0, 2]);
  });

  it('frames the kept subjects with room, inside the picture', () => {
    const subjects = [square(0, 0.2, 0.2), square(0.5, 0.5, 0.2)];
    const box = boxOf(subjects, [0, 1])!;
    expect(box.x).toBe(0);
    expect(box.y).toBeCloseTo(0.158);
    expect(box.x + box.width).toBeCloseTo(0.742);
    expect(centerOf(boxOf(subjects, [1]))!.x).toBeCloseTo(0.6);
    expect(boxOf(subjects, [])).toBeNull();
    expect(centerOf(null)).toBeNull();
  });

  it('names the button after what was found', () => {
    expect([0, 1, 2, 3].map(cutLabel)).toEqual([
      'Motiv ausschneiden', 'Motiv ausschneiden', 'Beide Motive ausschneiden', 'Alle Motive ausschneiden',
    ]);
  });
});

describe('strokes', () => {
  it('draws only what the picture does not have yet', () => {
    expect(pendingStrokes([0, 1, 2], [0, 1])).toEqual([2]);
    expect(pendingStrokes([0], [0, 1])).toEqual([]);
    expect(pendingStrokes([0, 3], [0, 1])).toEqual([]);
  });

  it('keeps points short', () => {
    expect(roundedPoints([0.123456789, 1 / 3])).toEqual([0.1235, 0.3333]);
  });
});
