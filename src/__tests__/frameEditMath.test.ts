import { describe, expect, it } from '@jest/globals';
import {
  canDrop,
  frameLabel,
  keepKnown,
  markOf,
  stepIndex,
  toggleTime,
} from '../components/EditorScreen/trim/frameEditMath';

describe('frameEditMath', () => {
  it('toggles a time in and out, sorted', () => {
    expect(toggleTime([300], 100)).toEqual([100, 300]);
    expect(toggleTime([100, 300], 100)).toEqual([300]);
  });

  it('marks dropped before held frames', () => {
    expect(markOf(100, [100], [100])).toBe('drop');
    expect(markOf(100, [], [100])).toBe('hold');
    expect(markOf(200, [100], [100])).toBe('normal');
  });

  it('steps inside the strip', () => {
    expect(stepIndex(0, -1, 5)).toBe(0);
    expect(stepIndex(4, 1, 5)).toBe(4);
    expect(stepIndex(2, 1, 5)).toBe(3);
    expect(stepIndex(2, 1, 0)).toBe(0);
  });

  it('keeps at least two frames', () => {
    expect(canDrop(0, [0, 50, 100], [])).toBe(true);
    expect(canDrop(0, [0, 50, 100], [50])).toBe(false);
    expect(canDrop(50, [0, 50, 100], [50])).toBe(true);
  });

  it('forgets edits of frames no longer in the strip', () => {
    expect(keepKnown([0, 33, 99], [0, 40, 99])).toEqual([0, 99]);
  });

  it('labels the position and the dropped count', () => {
    expect(frameLabel(2, 24, 0)).toBe('Frame 3 von 24');
    expect(frameLabel(2, 24, 2)).toBe('Frame 3 von 24 · 2 weg');
  });
});
