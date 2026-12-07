import { describe, expect, it } from '@jest/globals';
import {
  estimatedFps,
  FRAME_BUDGET,
  smoothLimitsMs,
  smoothnessOf,
  smoothSegments,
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

  it('starts the bar at the start handle and fills the timeline', () => {
    const segs = smoothSegments(10_000, 1000, 1, 'loop');
    expect(segs.map((s) => s.level)).toEqual(['smooth', 'ok', 'choppy']);
    expect(segs[0]).toEqual({ level: 'smooth', leftPct: 10, widthPct: 30 });
    expect(segs[2]!.leftPct + segs[2]!.widthPct).toBeCloseTo(100);
  });

  it('drops pieces that do not fit on a short clip', () => {
    expect(smoothSegments(2000, 0, 1, 'loop').map((s) => s.level)).toEqual(['smooth']);
    expect(smoothSegments(0, 0, 1, 'loop')).toEqual([]);
  });
});
