import { describe, expect, it } from '@jest/globals';
import {
  cutoutPreviewMs,
  edgeAtPlayhead,
  handleOf,
  innerReach,
  isWhole,
  frameNumber,
  MAX_CLIP_MS,
  MIN_CLIP_MS,
  moveEdge,
  pickEdge,
  rangeLabel,
  snapToFrame,
  snapToPlayhead,
  trimTimeLabel,
  wholeRange,
} from '../components/EditorScreen/trim/trimMath';

describe('trimMath', () => {
  it('keeps the clip between 0.4 and 10 s when moving an edge', () => {
    expect(moveEdge('start', 4900, 0, 5000, 20_000)).toEqual([5000 - MIN_CLIP_MS, 5000]);
    expect(moveEdge('start', 0, 0, 15_000, 20_000)).toEqual([15_000 - MAX_CLIP_MS, 15_000]);
    expect(moveEdge('end', 30_000, 0, 5000, 20_000)).toEqual([0, MAX_CLIP_MS]);
    expect(moveEdge('end', 100, 1000, 5000, 20_000)).toEqual([1000, 1000 + MIN_CLIP_MS]);
    expect(moveEdge('end', 8000, 0, 5000, 6000)).toEqual([0, 6000]);
  });

  it('snaps to whole frames at 30 fps', () => {
    expect(snapToFrame(50)).toBeCloseTo((1000 / 30) * 2);
    expect(frameNumber(0)).toBe(1);
    expect(frameNumber(1000)).toBe(31);
  });

  it('snaps to the parked playhead only nearby', () => {
    expect(snapToPlayhead(1040, 1000, 50)).toBe(1000);
    expect(snapToPlayhead(1100, 1000, 50)).toBe(1100);
    expect(snapToPlayhead(1040, null, 50)).toBe(1040);
  });

  it('moves the other edge along when setting an edge at the playhead', () => {
    expect(edgeAtPlayhead('start', 6000, 1000, 4000, 20_000)).toEqual([6000, 9000]);
    expect(edgeAtPlayhead('end', 2000, 5000, 8000, 20_000)).toEqual([0, 2000]);
    const [s, e] = edgeAtPlayhead('start', 19_900, 0, 5000, 20_000);
    expect(e - s).toBeGreaterThanOrEqual(MIN_CLIP_MS);
    expect(e).toBeLessThanOrEqual(20_000);
  });

  it('grabs handles towards the middle, not towards the screen edge', () => {
    // Start handle drawn at 9 (strip start), end handle at 291, 18 px wide.
    expect(pickEdge(30, 9, 291, 18, 28, 8)).toBe('start');
    expect(pickEdge(48, 9, 291, 18, 28, 8)).toBeNull();
    expect(pickEdge(270, 9, 291, 18, 28, 8)).toBe('end');
    expect(pickEdge(150, 9, 291, 18, 28, 8)).toBeNull();
    // Outside reach is short.
    expect(pickEdge(104, 120, 291, 18, 28, 8)).toBe('start');
    expect(pickEdge(101, 120, 291, 18, 28, 8)).toBeNull();
  });

  it('gives overlapping reaches to the nearer handle', () => {
    expect(pickEdge(100, 95, 125, 18, 28, 8)).toBe('start');
    expect(pickEdge(120, 95, 125, 18, 28, 8)).toBe('end');
  });
});

describe('cutoutPreviewMs', () => {
  it('picks the middle of the clip on a whole frame', () => {
    expect(cutoutPreviewMs(0, 2000)).toBe(1000);
    expect(cutoutPreviewMs(1000, 1010)).toBe(cutoutPreviewMs(1000, 1012));
  });

  it('never goes below zero or before the start', () => {
    expect(cutoutPreviewMs(-500, 0)).toBe(0);
    expect(cutoutPreviewMs(3000, 1000)).toBe(3000);
  });
});

describe('rangeLabel', () => {
  it('shows start, end and length in seconds', () => {
    expect(rangeLabel(400, 3200)).toBe('0,4 – 3,2 s · 2,8 s');
    expect(rangeLabel(0, 0)).toBe('0,0 – 0,0 s · 0,0 s');
  });
});

describe('handles', () => {
  it('leaves room for the white line between the handles of a short clip', () => {
    expect(innerReach(300, 20, 32)).toBe(32);
    expect(innerReach(60, 20, 32)).toBe(11);
    expect(innerReach(0, 20, 32)).toBe(-10);
  });

  it('knows the handles of picture and sound', () => {
    expect(handleOf('start', false)).toBe('start');
    expect(handleOf('end', true)).toBe('soundEnd');
  });
});

describe('wholeRange', () => {
  it('takes in everything, of a long recording 10 s from the start on', () => {
    expect(wholeRange(1000, 4000)).toEqual([0, 4000]);
    expect(wholeRange(5000, 30_000)).toEqual([5000, 15_000]);
    expect(wholeRange(25_000, 30_000)).toEqual([20_000, 30_000]);
  });

  it('knows when nothing more can be shown', () => {
    expect(isWhole(0, 4000, 4000)).toBe(true);
    expect(isWhole(0, 3900, 4000)).toBe(false);
    expect(isWhole(5000, 15_000, 30_000)).toBe(true);
  });
});

describe('trimTimeLabel', () => {
  const s = { trimFine: null, scrubMs: null, parkedMs: null, trimStartMs: 0, trimEndMs: 3000 };
  it('says nothing while the clip plays', () => { expect(trimTimeLabel(s)).toBeNull(); });
  it('names the handle that is set', () => {
    expect(trimTimeLabel({ ...s, scrubMs: 3000 })).toBe('Ende 3,00 s · Bild 91');
    expect(trimTimeLabel({ ...s, trimFine: 'soundStart', scrubMs: 500 })).toBe('Ton-Anfang 0,50 s · Bild 16');
  });
  it('shows the time of the parked line', () => { expect(trimTimeLabel({ ...s, parkedMs: 1000 })).toBe('1,00 s · Bild 31'); });
});
