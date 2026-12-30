import { describe, expect, it } from '@jest/globals';
import {
  canFit,
  clampShift,
  fitPlacement,
  followTrim,
  moveSoundEdge,
  moveWindow,
  slideInWindow,
  soundLengthMs,
  soundSegment,
  stillWindow,
  startPlacement,
  unlink,
  waveBars,
} from '../components/EditorScreen/sound/soundTrackMath';

describe('soundSegment', () => {
  it('plays the video’s own sound exactly under the range when linked', () => {
    const p = startPlacement(true, 1000, 4000);
    expect(soundSegment(p, 1000, 4000, 8000)).toEqual({ startMs: 1000, endMs: 4000, padMs: 0 });
  });

  it('starts a picked sound at its beginning under the range start', () => {
    const p = startPlacement(false, 2000, 5000);
    expect(soundSegment(p, 2000, 5000, 60_000)).toEqual({ startMs: 0, endMs: 3000, padMs: 0 });
  });

  it('pads with silence when the sound starts later than the range', () => {
    const p = { ...startPlacement(false, 0, 5000), shiftMs: 1500 };
    expect(soundSegment(p, 0, 5000, 10_000)).toEqual({ startMs: 0, endMs: 3500, padMs: 1500 });
  });

  it('uses the dark handles when unlinked', () => {
    const p = { ...unlink(startPlacement(true, 0, 6000), 0, 6000), fromMs: 2000, toMs: 4000 };
    expect(soundSegment(p, 0, 6000, 6000)).toEqual({ startMs: 2000, endMs: 4000, padMs: 2000 });
  });

  it('never builds more than 10 s and nothing when the sound has ended', () => {
    const p = startPlacement(true, 0, 30_000);
    expect(soundSegment(p, 0, 30_000, 30_000)?.endMs).toBe(10_000);
    const late = { ...startPlacement(false, 0, 3000), shiftMs: -5000 };
    expect(soundSegment(late, 0, 3000, 4000)).toBeNull();
  });
});

describe('sliding and handles', () => {
  it('keeps a little sound under the video', () => {
    expect(clampShift(-9000, 5000, 4000)).toBe(-4800);
    expect(clampShift(9000, 5000, 4000)).toBe(3800);
    expect(clampShift(100, 5000, 4000)).toBe(100);
  });

  it('keeps the dark handles apart and inside the video', () => {
    const p = unlink(startPlacement(true, 0, 4000), 0, 4000);
    expect(moveSoundEdge(p, 'start', 3900, 4000).fromMs).toBe(3700);
    expect(moveSoundEdge(p, 'end', 9000, 4000).toMs).toBe(4000);
    expect(moveSoundEdge(p, 'start', -50, 4000).fromMs).toBe(0);
  });
});

describe('still image window', () => {
  it('starts on the first 10 s and keeps its length when dragged', () => {
    const w = stillWindow(40_000);
    expect(w).toMatchObject({ fromMs: 0, toMs: 10_000 });
    expect(moveWindow(w, 35_000, 40_000)).toMatchObject({ fromMs: 30_000, toMs: 40_000 });
    expect(moveWindow(w, -100, 40_000)).toMatchObject({ fromMs: 0, toMs: 10_000 });
  });

  it('never lets the handles make it longer than 10 s', () => {
    const w = { ...stillWindow(40_000), fromMs: 5000, toMs: 8000 };
    expect(moveSoundEdge(w, 'end', 30_000, 40_000, 10_000).toMs).toBe(15_000);
    expect(moveSoundEdge(w, 'start', 0, 40_000, 10_000).fromMs).toBe(0);
    expect(stillWindow(4000).toMs).toBe(4000);
  });
});

describe('waveBars', () => {
  it('lines the waveform up with the filmstrip', () => {
    const bars = waveBars([0.5, 1, 0], 2000, 0, 4000, 400);
    expect(bars.map((b) => Math.round(b.left))).toEqual([0, 67, 133]);
    expect(bars[2]!.peak).toBeCloseTo(0.08);
  });

  it('leaves out bars outside the lane', () => {
    expect(waveBars([1, 1], 2000, 5000, 4000, 400)).toEqual([]);
    expect(waveBars([], 2000, 0, 4000, 400)).toEqual([]);
  });
});

describe('"Einpassen"', () => {
  it('changes the tempo so the whole sound fills the range', () => {
    const p = fitPlacement(3000, 1000, 3000);
    expect(p).toMatchObject({ linked: true, shiftMs: 1000, tempo: 1.5 });
    expect(soundLengthMs(p, 3000)).toBe(2000);
    expect(soundSegment(p, 1000, 3000, 3000)).toEqual({ startMs: 0, endMs: 3000, padMs: 0 });
    expect(canFit(p, 3000, 1000, 3000)).toBe(false);
  });

  it('stops at half and double tempo', () => {
    expect(fitPlacement(9000, 0, 1000).tempo).toBe(2);
    expect(fitPlacement(500, 0, 4000).tempo).toBe(0.5);
  });

  it('is offered only when it changes something', () => {
    expect(canFit(startPlacement(false, 0, 2000), 3000, 0, 2000)).toBe(true);
    expect(canFit(startPlacement(false, 0, 3000), 3000, 0, 3000)).toBe(false);
    expect(canFit(startPlacement(false, 0, 3000), 0, 0, 3000)).toBe(false);
  });

  it('cuts in the time of the source when the tempo is changed', () => {
    const p = { ...startPlacement(false, 0, 1000), tempo: 2 };
    expect(soundSegment(p, 0, 1000, 4000)).toEqual({ startMs: 0, endMs: 2000, padMs: 0 });
  });
});

describe('slideInWindow', () => {
  const window = { shiftMs: 0, linked: false, fromMs: 1000, toMs: 2000 };

  it('keeps the window full with a longer sound', () => {
    expect(slideInWindow(window, 5000, 3000)).toEqual({ ...window, shiftMs: 1000 });
    expect(slideInWindow(window, -5000, 3000)).toEqual({ ...window, shiftMs: -1000 });
    expect(slideInWindow(window, 200, 3000)).toEqual({ ...window, shiftMs: 200 });
  });

  it('keeps a shorter sound inside the window', () => {
    expect(slideInWindow(window, 0, 400).shiftMs).toBe(1000);
    expect(slideInWindow(window, 1900, 400).shiftMs).toBe(1600);
  });
});

describe('followTrim', () => {
  const before = { startMs: 0, endMs: 4000 };
  const full = { shiftMs: 0, linked: false, fromMs: 0, toMs: 4000 };

  it('leaves a linked sound alone', () => {
    const linked = { ...full, linked: true };
    expect(followTrim(linked, before, { startMs: 1000, endMs: 2000 }, 4000)).toBe(linked);
  });

  it('moves handles that lay on the edges of the clip along with them', () => {
    expect(followTrim(full, before, { startMs: 1000, endMs: 2500 }, 4000)).toMatchObject({ fromMs: 1000, toMs: 2500, shiftMs: 0 });
    expect(followTrim({ ...full, fromMs: 1000, toMs: 2500 }, { startMs: 1000, endMs: 2500 }, before, 4000)).toMatchObject({ fromMs: 0, toMs: 4000 });
  });

  it('keeps own handles, but never outside the clip', () => {
    const own = { ...full, fromMs: 1000, toMs: 2000 };
    expect(followTrim(own, before, { startMs: 500, endMs: 3000 }, 4000)).toMatchObject({ fromMs: 1000, toMs: 2000 });
    expect(followTrim(own, before, { startMs: 1500, endMs: 3000 }, 4000)).toMatchObject({ fromMs: 1500, toMs: 2000 });
    const squeezed = followTrim(own, before, { startMs: 3000, endMs: 4000 }, 4000);
    expect(squeezed.fromMs).toBeGreaterThanOrEqual(3000);
    expect(squeezed.toMs - squeezed.fromMs).toBeGreaterThanOrEqual(300);
  });
});
