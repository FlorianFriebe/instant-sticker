import { describe, expect, it } from '@jest/globals';
import {
  estimatedFps,
  FRAME_BUDGET,
  OK_SHARE,
  scalePosition,
  SMOOTH_SHARE,
  smoothLimitsMs,
  smoothnessOf,
} from '../components/EditorScreen/trim/smoothMath';

describe('smoothMath', () => {
  it('spreads the frame budget over the played time', () => {
    expect(estimatedFps(2000, 1, 'loop')).toBe(FRAME_BUDGET / 2);
    // Twice the tempo plays half as long, so more frames per second.
    expect(estimatedFps(2000, 2, 'loop')).toBe(FRAME_BUDGET);
    // "Hin und her" plays every frame twice.
    expect(estimatedFps(2000, 1, 'bounce')).toBe(FRAME_BUDGET / 4);
  });

  it('rates short clips smooth and long ones choppy', () => {
    expect(smoothnessOf(2500, 1, 'loop')).toBe('smooth');
    expect(smoothnessOf(4000, 1, 'loop')).toBe('ok');
    expect(smoothnessOf(8000, 1, 'loop')).toBe('choppy');
  });

  it('gives the limits as clip lengths', () => {
    expect(smoothLimitsMs(1, 'loop')).toEqual({ smoothMs: 3000, okMs: 5000 });
    expect(smoothLimitsMs(1, 'bounce')).toEqual({ smoothMs: 1500, okMs: 2500 });
  });

  it('places the clip on the green, yellow and red scale', () => {
    expect(scalePosition(0, 1, 'loop')).toBe(0);
    expect(scalePosition(3000, 1, 'loop')).toBeCloseTo(SMOOTH_SHARE);
    expect(scalePosition(5000, 1, 'loop')).toBeCloseTo(SMOOTH_SHARE + OK_SHARE);
    expect(scalePosition(10_000, 1, 'loop')).toBe(1);
    // Twice the tempo and "Hin & her" cancel each other out.
    expect(scalePosition(2000, 2, 'bounce')).toBeCloseTo(scalePosition(2000, 1, 'loop'));
    expect(scalePosition(10_000, 1, 'bounce')).toBe(1);
  });
});
