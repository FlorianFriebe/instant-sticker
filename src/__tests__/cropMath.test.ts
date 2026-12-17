/** Crop geometry: aspect locks, which handle a touch grabs, dragging, and zoom/pan limits. */
import { describe, expect, it } from '@jest/globals';
import {
  clampViewPan,
  detectDragMode,
  dragCrop,
  fitCropToAspectLock,
  fitViewToCrop,
  getTargetPixelRatio,
  MIN_CROP_FRAC,
} from '../components/CropCanvas/cropMath';

const full = { x: 0, y: 0, width: 1, height: 1 };
const box = { left: 0, top: 0, width: 400, height: 400 };
const half = { x: 0.25, y: 0.25, width: 0.5, height: 0.5 };

const inUnit = (c: { x: number; y: number; width: number; height: number }) => {
  expect(c.x).toBeGreaterThanOrEqual(0);
  expect(c.y).toBeGreaterThanOrEqual(0);
  expect(c.x + c.width).toBeLessThanOrEqual(1 + 1e-9);
  expect(c.y + c.height).toBeLessThanOrEqual(1 + 1e-9);
};

describe('getTargetPixelRatio', () => {
  it('reads "B:H" and rejects free or broken locks', () => {
    expect(getTargetPixelRatio('4:5')).toBeCloseTo(0.8);
    expect(getTargetPixelRatio('1:1')).toBe(1);
    expect(getTargetPixelRatio('free')).toBeNull();
    expect(getTargetPixelRatio('0:5' as never)).toBeNull();
    expect(getTargetPixelRatio('x' as never)).toBeNull();
  });
});

describe('fitCropToAspectLock', () => {
  it('keeps the crop for free format or unknown media size', () => {
    expect(fitCropToAspectLock(half, 100, 100, 'free')).toBe(half);
    expect(fitCropToAspectLock(half, 0, 100, '1:1')).toBe(half);
  });

  it('makes a square crop square in pixels on a wide video', () => {
    const c = fitCropToAspectLock(full, 1920, 1080, '1:1');
    expect(c.width * 1920).toBeCloseTo(c.height * 1080);
    expect(c.height).toBeCloseTo(1);
    inUnit(c);
    // stays centred
    expect(c.x + c.width / 2).toBeCloseTo(0.5);
  });

  it('never goes below the minimum size', () => {
    const tiny = { x: 0.5, y: 0.5, width: 0.001, height: 0.001 };
    const c = fitCropToAspectLock(tiny, 100, 100, '1:1');
    expect(c.width).toBeGreaterThanOrEqual(MIN_CROP_FRAC - 1e-9);
    inUnit(c);
  });
});

describe('detectDragMode', () => {
  // crop 100..300 px on a 400 px box
  it('moves from the middle', () => {
    expect(detectDragMode(200, 200, box, half, 1)).toBe('MOVE_CROP');
  });

  it('grabs corners and edges, also a little outside', () => {
    expect(detectDragMode(95, 95, box, half, 1)).toBe('TL');
    expect(detectDragMode(305, 95, box, half, 1)).toBe('TR');
    expect(detectDragMode(95, 305, box, half, 1)).toBe('BL');
    expect(detectDragMode(305, 305, box, half, 1)).toBe('BR');
    expect(detectDragMode(200, 95, box, half, 1)).toBe('T');
    expect(detectDragMode(200, 305, box, half, 1)).toBe('B');
    expect(detectDragMode(95, 200, box, half, 1)).toBe('L');
    expect(detectDragMode(305, 200, box, half, 1)).toBe('R');
    expect(detectDragMode(330, 200, box, half, 1)).toBe('R');
    expect(detectDragMode(200, 70, box, half, 1)).toBe('T');
  });

  it('pans the view outside the crop only when zoomed in', () => {
    expect(detectDragMode(10, 10, box, half, 1)).toBe('NONE');
    expect(detectDragMode(10, 10, box, half, 2)).toBe('PAN_VIEW');
    expect(detectDragMode(10, 10, { ...box, width: 0 }, half, 2)).toBe('NONE');
  });

  it('keeps a tiny crop movable', () => {
    const tiny = { x: 0.5, y: 0.5, width: 0.02, height: 0.02 }; // 8 px
    expect(detectDragMode(202, 202, box, tiny, 1)).toBe('MOVE_CROP');
  });
});

describe('dragCrop', () => {
  it('moves without leaving the media', () => {
    expect(dragCrop('MOVE_CROP', half, 0.1, -0.1, null)).toEqual({ x: 0.35, y: 0.15, width: 0.5, height: 0.5 });
    const c = dragCrop('MOVE_CROP', half, 5, 5, null);
    expect(c.x).toBeCloseTo(0.5);
    expect(c.y).toBeCloseTo(0.5);
  });

  it('resizes freely from each side and stops at the minimum', () => {
    expect(dragCrop('R', half, 0.1, 0, null).width).toBeCloseTo(0.6);
    expect(dragCrop('L', half, -0.1, 0, null)).toMatchObject({ x: 0.15 });
    expect(dragCrop('T', half, 0, -0.1, null).height).toBeCloseTo(0.6);
    expect(dragCrop('B', half, 0, 0.1, null).height).toBeCloseTo(0.6);
    expect(dragCrop('BR', half, -1, -1, null).width).toBeCloseTo(MIN_CROP_FRAC);
    inUnit(dragCrop('TL', half, -1, -1, null));
  });

  it('keeps a locked ratio on every handle', () => {
    for (const mode of ['TL', 'TR', 'BL', 'BR', 'L', 'R', 'T', 'B'] as const) {
      const c = dragCrop(mode, half, 0.08, 0.05, 1);
      expect(c.width / c.height).toBeCloseTo(1);
      inUnit(c);
    }
    const wide = dragCrop('BR', half, 1, 1, 2);
    expect(wide.width / wide.height).toBeCloseTo(2);
    inUnit(wide);
  });
});

describe('view zoom', () => {
  const size = { width: 400, height: 400 };

  it('centres at 1× and limits panning when zoomed', () => {
    expect(clampViewPan({ zoom: 1, panX: 50, panY: 50 }, box, size)).toEqual({ zoom: 1, panX: 0, panY: 0 });
    const z = clampViewPan({ zoom: 2, panX: 9999, panY: -9999 }, box, size);
    expect(z.panX).toBe(248);
    expect(z.panY).toBe(-248);
  });

  it('zooms onto a small crop, never below 1×', () => {
    const v = fitViewToCrop({ x: 0.4, y: 0.4, width: 0.2, height: 0.2 }, box, size, 0.8);
    expect(v.zoom).toBeCloseTo(4);
    expect(v.panX).toBeCloseTo(0);
    expect(fitViewToCrop(full, box, size, 0.8).zoom).toBe(1);
  });
});
