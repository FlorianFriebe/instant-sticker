import { describe, expect, it } from '@jest/globals';
import { type CurvePoint, timeMap } from '../components/EditorScreen/trim/curveMath';
import { needsSync, soundPositionMs, type RunRange } from '../components/EditorScreen/sound/soundClock';

const at = (speed: number, points: CurvePoint[] = []) => timeMap(points, speed, 1000, 3000);
const range: RunRange = { timing: at(1), playback: 'loop', reverse: false };

describe('soundPositionMs', () => {
  it('runs with the picture from the start of the range', () => {
    expect(soundPositionMs(1000, 'forward', range)).toBe(0);
    expect(soundPositionMs(2500, 'forward', range)).toBe(1500);
    expect(soundPositionMs(900, 'forward', range)).toBe(0);
    expect(soundPositionMs(3010, 'forward', range)).toBe(2000);
  });

  it('counts in sticker time when the tempo changes', () => {
    expect(soundPositionMs(2000, 'forward', { ...range, timing: at(2) })).toBe(500);
    expect(soundPositionMs(2000, 'forward', { ...range, timing: at(0.5), playback: 'once' })).toBe(2000);
  });

  it('follows a tempo curve', () => {
    const jump = { ...range, timing: at(1, [{ ms: 1000, value: 2, hard: true }, { ms: 2000, value: 0.5 }]) };
    expect(soundPositionMs(2000, 'forward', jump)).toBe(500);
    expect(soundPositionMs(2500, 'forward', jump)).toBe(1500);
    expect(soundPositionMs(2500, 'backward', { ...jump, reverse: true })).toBe(1000);
  });

  it('starts at the end of the range when it plays backwards', () => {
    const back = { ...range, reverse: true };
    expect(soundPositionMs(3000, 'backward', back)).toBe(0);
    expect(soundPositionMs(1500, 'backward', back)).toBe(1500);
  });

  it('puts the way back after a whole first run', () => {
    const bounce: RunRange = { ...range, playback: 'bounce' };
    expect(soundPositionMs(1500, 'forward', bounce)).toBe(500);
    expect(soundPositionMs(2500, 'backward', bounce)).toBe(2500);
    const reversed = { ...bounce, reverse: true, timing: at(2) };
    expect(soundPositionMs(2500, 'backward', reversed)).toBe(250);
    expect(soundPositionMs(1500, 'forward', reversed)).toBe(1250);
  });
});

describe('needsSync', () => {
  const told = { positionMs: 400, atMs: 10_000 };
  it('tells the player at the start, on a new run, after a jump and once a second', () => {
    expect(needsSync(null, 0, 10_000)).toBe(true);
    expect(needsSync(told, 0, 10_200)).toBe(true);
    expect(needsSync(told, 1200, 10_200)).toBe(true);
    expect(needsSync(told, 1400, 11_000)).toBe(true);
  });
  it('leaves it alone while both run side by side', () => {
    expect(needsSync(told, 433, 10_033)).toBe(false);
    expect(needsSync(told, 850, 10_500)).toBe(false);
  });
});
