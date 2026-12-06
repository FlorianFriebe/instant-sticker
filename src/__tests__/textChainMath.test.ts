import { describe, expect, it } from '@jest/globals';
import {
  boxSizePx,
  isDistorted,
  isRatioLocked,
  scaleTextBoxByCorner,
  stepBoxSize,
  undistortBox,
} from '../components/CropCanvas/memeTextMath';
import type { MemeTextBox } from '../types';

const box: MemeTextBox = { x: 0.5, y: 0.5, w: 0.4, h: 0.2 };

describe('text chain', () => {
  it('treats a missing lock as closed', () => {
    expect(isRatioLocked({})).toBe(true);
    expect(isRatioLocked({ locked: true })).toBe(true);
    expect(isRatioLocked({ locked: false })).toBe(false);
  });

  it('corner drag with the chain closed keeps the shape and the top-left corner', () => {
    const next = scaleTextBoxByCorner(box, 40, 0, 400, 400);
    expect(next.w / next.h).toBeCloseTo(box.w / box.h, 6);
    expect(next.w).toBeGreaterThan(box.w);
    expect(next.x - next.w / 2).toBeCloseTo(box.x - box.w / 2, 6);
    expect(next.y - next.h / 2).toBeCloseTo(box.y - box.h / 2, 6);
    expect(isDistorted({ box: next, stretch: { w: box.w, h: box.h } })).toBe(false);
  });

  it('corner drag inwards shrinks evenly', () => {
    const next = scaleTextBoxByCorner(box, -30, -30, 400, 400);
    expect(next.w).toBeLessThan(box.w);
    expect(next.w / next.h).toBeCloseTo(2, 6);
  });

  it('closing the chain brings the height back to the text shape', () => {
    const pulled = { box: { ...box, h: 0.5 }, stretch: { w: 0.4, h: 0.2 } };
    expect(isDistorted(pulled)).toBe(true);
    const fixed = undistortBox(pulled);
    expect(fixed.w).toBe(0.4);
    expect(fixed.h).toBeCloseTo(0.2, 6);
    expect(isDistorted({ box: fixed, stretch: pulled.stretch })).toBe(false);
  });

  it('measures px on the 512 px sticker', () => {
    expect(boxSizePx(box, 1)).toEqual({ w: 205, h: 102 });
    expect(boxSizePx({ w: 1, h: 1 }, 2)).toEqual({ w: 512, h: 256 });
    expect(boxSizePx({ w: 1, h: 1 }, 0.5)).toEqual({ w: 256, h: 512 });
  });

  it('stepper: chain closed moves both sides, open only one', () => {
    const locked = stepBoxSize(box, 'w', 16, 1, true);
    expect(locked.w / locked.h).toBeCloseTo(2, 6);
    expect(boxSizePx(locked, 1).w).toBe(221);
    const free = stepBoxSize(box, 'h', 16, 1, false);
    expect(free.w).toBe(box.w);
    expect(boxSizePx(free, 1).h).toBe(118);
  });
});
