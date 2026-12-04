import { describe, expect, it } from '@jest/globals';
import {
  edgeAtPlayhead,
  fineZoom,
  frameNumber,
  MAX_CLIP_MS,
  MIN_CLIP_MS,
  moveEdge,
  snapToFrame,
  snapToPlayhead,
} from '../components/EditorScreen/trimMath';

describe('trimMath', () => {
  it('keeps the clip between 0.4 and 10 s when moving an edge', () => {
    expect(moveEdge('start', 4900, 0, 5000, 20_000)).toEqual([5000 - MIN_CLIP_MS, 5000]);
    expect(moveEdge('start', 0, 0, 15_000, 20_000)).toEqual([15_000 - MAX_CLIP_MS, 15_000]);
    expect(moveEdge('end', 30_000, 0, 5000, 20_000)).toEqual([0, MAX_CLIP_MS]);
    expect(moveEdge('end', 100, 1000, 5000, 20_000)).toEqual([1000, 1000 + MIN_CLIP_MS]);
    expect(moveEdge('end', 8000, 0, 5000, 6000)).toEqual([0, 6000]);
  });

  it('snaps to whole frames at 30 fps', () => {
    expect(snapToFrame(50)).toBeCloseTo(1000 / 30 * 2);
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
});
