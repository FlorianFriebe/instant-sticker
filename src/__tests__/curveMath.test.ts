/** Checks the curve calculation (the values also stand in SettingCurveTest.kt) and the points under the finger. */
import { describe, expect, it } from '@jest/globals';
import { withStillVolumePoints, withVolumePoints } from '../components/EditorScreen/sound/fadePoints';
import { DEFAULT_SOUND_EXTRAS } from '../components/EditorScreen/sound/useStickerSound';
import { type CurvePoint, timeMap, valueAt } from '../components/EditorScreen/trim/curveMath';
import { addPoint, hitPoint, movePoint, msOf, valueOf, xOf, yOf } from '../components/EditorScreen/trim/curveTouch';
import type { EditorSoundDraft } from '../types';

const points: CurvePoint[] = [{ ms: 1000, value: 1 }, { ms: 2000, value: 0.25, hard: true }, { ms: 3000, value: 4 }];

describe('curve calculation', () => {
  it('gives the same times as the Kotlin side', () => {
    const times = timeMap(points, 1, 500, 4000);
    expect(times.totalMs).toBeCloseTo(6990.3773, 3);
    expect(times.playedAt(2500)).toBeCloseTo(4740.3773, 3);
    expect(valueAt('tempo', points, 1, 1250)).toBeCloseTo(0.805245, 5);
    expect(times.sourceAt(times.playedAt(2500))).toBeCloseTo(2500, 3);
    expect(times.speed).toBeCloseTo(3500 / 6990.3773, 5);
  });

  it('is a plain division without points', () => {
    const times = timeMap([], 2, 1000, 3000);
    expect(times.totalMs).toBeCloseTo(1000);
    expect(times.sourceAt(250)).toBeCloseTo(1500);
    expect(timeMap([], 9, 0, 400).totalMs).toBeCloseTo(100);
  });
});

describe('points under the finger', () => {
  const axis = { startMs: 1000, endMs: 3000, width: 300 };
  it('finds places and values back', () => {
    expect(msOf(axis, xOf(axis, 1700))).toBeCloseTo(1700);
    expect(msOf(axis, -50)).toBe(1000);
    for (const value of [0.25, 0.5, 1, 2, 4]) expect(valueOf('tempo', yOf('tempo', value, 36), 36)).toBe(value);
    for (const value of [0, 50, 100, 200]) expect(valueOf('volume', yOf('volume', value, 36), 36)).toBe(value);
    expect(valueOf('tempo', yOf('tempo', 1.05, 36), 36)).toBe(1);
  });

  it('hits the nearest point in reach', () => {
    const x = xOf(axis, 2000);
    expect(hitPoint('tempo', points, axis, 36, x + 5, yOf('tempo', 0.25, 36))).toBe(1);
    expect(hitPoint('tempo', points, axis, 36, x + 60, 18)).toBeNull();
  });

  it('keeps the points in order and apart', () => {
    expect(addPoint(points, axis, 1500, 2)?.points.map((p) => p.ms)).toEqual([1000, 1500, 2000, 3000]);
    expect(addPoint([{ ms: 1500, value: 1 }, { ms: 1600, value: 1 }], axis, 1550, 2)).toBeNull();
    expect(movePoint(points, 1, axis, 5000, 1)[1]).toEqual({ ms: 2920, value: 1, hard: true });
  });
});

describe('fades of older projects', () => {
  const style = { trimStartMs: 1000, trimEndMs: 5000, speedMultiplier: 2, playback: 'loop' as const };
  const sound = (fadeInMs: number, fadeOutMs: number): EditorSoundDraft => ({
    source: 'original', uri: null, volume: 100, placement: { linked: true, shiftMs: 0, fromMs: 0, toMs: 5000 },
    extras: { ...DEFAULT_SOUND_EXTRAS, fadeInMs, fadeOutMs },
  });

  it('become points as long as they were heard', () => {
    const converted = withVolumePoints(sound(500, 250), style)!;
    expect(converted.extras).toMatchObject({ fadeInMs: 0, fadeOutMs: 0 });
    expect(converted.volumePoints).toEqual([
      { ms: 1000, value: 0 }, { ms: 2000, value: 100 }, { ms: 4500, value: 100 }, { ms: 5000, value: 0 },
    ]);
  });

  it('change sides backwards and stand once for "Hin & her"', () => {
    expect(withVolumePoints(sound(500, 0), { ...style, reverse: true })!.volumePoints).toEqual([{ ms: 4000, value: 100 }, { ms: 5000, value: 0 }]);
    expect(withVolumePoints(sound(0, 500), { ...style, playback: 'bounce' })!.volumePoints).toEqual([{ ms: 1000, value: 0 }, { ms: 2000, value: 100 }]);
  });

  it('follow the window of a still image', () => {
    const still = { ...sound(500, 250), placement: { linked: true, shiftMs: 0, fromMs: 2000, toMs: 6000 } };
    expect(withStillVolumePoints(still)!.volumePoints).toEqual([
      { ms: 2000, value: 0 }, { ms: 2500, value: 100 }, { ms: 5750, value: 100 }, { ms: 6000, value: 0 },
    ]);
  });

  it('leave a sound without fades alone', () => {
    const plain = sound(0, 0);
    expect(withVolumePoints(plain, style)).toBe(plain);
  });
});
