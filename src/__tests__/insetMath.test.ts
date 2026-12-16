/** Source-pixel crop steps retain center, bounds and fixed formats. */
import { describe, expect, it } from '@jest/globals';
import { cropPixelSteps, insetCropByPixels } from '../components/EditorScreen/crop/insetMath';

const base = { x: 0.25, y: 0.25, width: 0.5, height: 0.5 };

describe('crop pixel steps', () => {
  it('moves each free edge by one source pixel', () => {
    const steps = cropPixelSteps(base, 1000, 500, false);
    const crop = insetCropByPixels(base, steps, -1);
    expect(crop.x * 1000).toBeCloseTo(251);
    expect(crop.y * 500).toBeCloseTo(126);
    expect((crop.x + crop.width) * 1000).toBeCloseTo(749);
    expect((crop.y + crop.height) * 500).toBeCloseTo(374);
    expect(insetCropByPixels(base, steps, 0)).toBe(base);
  });

  it('scales both axes around the center for a locked format', () => {
    const crop = insetCropByPixels(base, cropPixelSteps(base, 1000, 500, true), 1);
    expect((crop.width * 1000) / (crop.height * 500)).toBeCloseTo(2);
    expect(crop.x + crop.width / 2).toBeCloseTo(0.5);
    expect(crop.y + crop.height / 2).toBeCloseTo(0.5);
    expect(crop.y * 500).toBeCloseTo(124);
  });

  it('stops at the source edge and before the minimum crop size', () => {
    const anchorAtEdge = { ...base, x: 0 };
    const steps = cropPixelSteps(anchorAtEdge, 1000, 500, false);
    expect(insetCropByPixels(anchorAtEdge, steps, 5)).toBe(anchorAtEdge);
    const minCrop = insetCropByPixels(anchorAtEdge, steps, -10000);
    expect(minCrop.height).toBeGreaterThanOrEqual(0.05);
    expect(minCrop.width).toBeGreaterThanOrEqual(0.05);
  });
});
