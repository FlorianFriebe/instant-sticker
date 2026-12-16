/** Verifies free-crop snapping, release hysteresis and bounds. */
import { describe, expect, it } from '@jest/globals';
import { NO_CROP_GUIDES, snapCropEdges } from '../components/CropCanvas/cropMagnetMath';

const box = { width: 400, height: 400 };
const crop = { x: 0.185, y: 0.191, width: 0.5, height: 0.5 };
const lines = { x: [0.2], y: [0.2] };

describe('crop magnet', () => {
  it('latches both axes only on a dragged corner', () => {
    const result = snapCropEdges(crop, 'TL', lines, box, NO_CROP_GUIDES);
    expect(result.crop).toMatchObject({ x: 0.2, y: 0.2 });
    expect(result.crop.x + result.crop.width).toBeCloseTo(crop.x + crop.width);
    expect(result.latched).toBe(true);
    expect(snapCropEdges(crop, 'MOVE_CROP', lines, box, NO_CROP_GUIDES).crop).toBe(crop);
  });

  it('holds beyond the acquisition distance, then releases to a guide', () => {
    const latched = snapCropEdges(crop, 'L', lines, box, NO_CROP_GUIDES);
    const held = snapCropEdges({ ...crop, x: 0.224 }, 'L', lines, box, latched.guides);
    expect(held.crop.x).toBe(0.2);
    expect(held.latched).toBe(false);
    const released = snapCropEdges({ ...crop, x: 0.24 }, 'L', lines, box, held.guides);
    expect(released.crop.x).toBe(0.24);
    expect(released.guides.x).toEqual({ position: 0.2, snapped: false });
  });

  it('ignores candidates that would shrink the crop past its minimum', () => {
    const narrow = { ...crop, width: 0.06 };
    const result = snapCropEdges(narrow, 'L', lines, box, NO_CROP_GUIDES);
    expect(result.crop).toBe(narrow);
    expect(result.guides.x).toBeNull();
  });
});
