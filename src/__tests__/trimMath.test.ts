import { describe, expect, it } from '@jest/globals';
import {
  cutBoxLeft,
  cutoutPreviewMs,
  edgeAtPlayhead,
  fineZoom,
  frameNumber,
  MAX_CLIP_MS,
  MIN_CLIP_MS,
  moveEdge,
  pickEdge,
  rangeLabel,
  snapToFrame,
  snapToPlayhead,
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

  it('zooms the strip between 1x and 60x', () => {
    expect(fineZoom(0, 300)).toBe(1);
    expect(fineZoom(100, 300)).toBe(1);
    expect(fineZoom(600_000, 300)).toBe(60);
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

describe('cutBoxLeft', () => {
  it('centres the buttons on the playhead', () => {
    expect(cutBoxLeft(150, 100, 300)).toBe(100);
  });

  it('keeps the buttons inside the strip', () => {
    expect(cutBoxLeft(10, 100, 300)).toBe(0);
    expect(cutBoxLeft(290, 100, 300)).toBe(200);
    expect(cutBoxLeft(50, 400, 300)).toBe(0);
  });
});
