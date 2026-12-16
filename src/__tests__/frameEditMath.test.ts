import { describe, expect, it } from '@jest/globals';
import {
  canDrop,
  changeFrameDrops,
  changeFrameFactors,
  frameLabel,
  frameStatus,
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

  it('only removes a selection when two frames remain, and restores a removed selection', () => {
    expect(changeFrameDrops([], [0, 40], [0, 40, 80])).toEqual([]);
    expect(changeFrameDrops([], [0, 40], [0, 40, 80, 120])).toEqual([0, 40]);
    expect(changeFrameDrops([0, 40], [0, 40], [0, 40, 80, 120])).toEqual([]);
  });

  it('replaces duration multipliers for the whole selection and resets 1×', () => {
    expect(changeFrameFactors([{ atMs: 40, factor: 2 }], [0, 40], 0.5))
      .toEqual([{ atMs: 0, factor: 0.5 }, { atMs: 40, factor: 0.5 }]);
    expect(changeFrameFactors([{ atMs: 40, factor: 4 }], [40], 1)).toEqual([]);
  });
});

describe('frameStatus', () => {
  const times = [0, 80, 160, 240];
  it('names one chosen frame', () => {
    expect(frameStatus(times, [80], [])).toBe('Frame 2 von 4');
    expect(frameStatus(times, [80], [160, 999])).toBe('Frame 2 von 4 · 1 weg');
  });
  it('counts several or none', () => {
    expect(frameStatus(times, [0, 160], [])).toBe('2 Frames gewählt');
    expect(frameStatus(times, [], [0, 80])).toBe('Kein Frame gewählt · 2 weg');
  });
});
