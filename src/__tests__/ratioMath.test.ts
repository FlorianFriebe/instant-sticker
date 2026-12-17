/** Ratio buttons (own values, Hoch/Quer) and the Motiv frame of the Zuschnitt tab. */
import { describe, expect, it } from '@jest/globals';
import {
  lockOrientation,
  parsePills,
  parseRatio,
  pillLock,
  pillMatches,
  stepRatio,
  subjectCrop,
  swapLock,
} from '../components/EditorScreen/crop/ratioMath';
import { CUSTOM_ASPECT_MAX, RATIO_PILLS } from '../components/EditorScreen/editorOptions';

describe('ratioMath (#299)', () => {
  it('reads ratios and rejects the rest', () => {
    expect(parseRatio('4:5')).toEqual({ w: 4, h: 5 });
    expect(parseRatio('free')).toBeNull();
    expect(parseRatio('0:3')).toBeNull();
  });

  it('turns a button for Quer and matches both forms', () => {
    expect(pillLock('4:5', false)).toBe('4:5');
    expect(pillLock('4:5', true)).toBe('5:4');
    expect(pillLock('9:16', true)).toBe('16:9');
    expect(pillMatches('4:5', '5:4')).toBe(true);
    expect(pillMatches('4:5', '3:4')).toBe(false);
    expect(pillMatches('1:1', 'free')).toBe(false);
  });

  it('knows Hoch, Quer and square', () => {
    expect(lockOrientation('3:4')).toBe('portrait');
    expect(lockOrientation('16:9')).toBe('landscape');
    expect(lockOrientation('1:1')).toBeNull();
    expect(lockOrientation('free')).toBeNull();
    expect(swapLock('4:5')).toBe('5:4');
    expect(swapLock('free')).toBe('free');
  });

  it('keeps own values within 1..max', () => {
    expect(stepRatio({ w: 1, h: 3 }, 'w', -1)).toEqual({ w: 1, h: 3 });
    expect(stepRatio({ w: 2, h: CUSTOM_ASPECT_MAX }, 'h', 1).h).toBe(CUSTOM_ASPECT_MAX);
    expect(stepRatio({ w: 2, h: 3 }, 'h', 1)).toEqual({ w: 2, h: 4 });
  });

  it('reads saved buttons and falls back per entry', () => {
    expect(parsePills(null)).toEqual(RATIO_PILLS);
    expect(parsePills('nope')).toEqual(RATIO_PILLS);
    expect(parsePills(JSON.stringify(['2:3', 7, 'x']))).toEqual(['2:3', RATIO_PILLS[1], RATIO_PILLS[2]]);
    // Saved before #340 (four buttons): the fourth value is dropped.
    expect(parsePills(JSON.stringify(['1:1', '4:5', '3:4', '9:16']))).toEqual(['1:1', '4:5', '3:4']);
  });
});

describe('subjectCrop (#300)', () => {
  const box = { x: 0.4, y: 0.3, width: 0.2, height: 0.4 };

  it('keeps the subject box when free', () => {
    expect(subjectCrop(box, 'free', 1000, 1000)).toEqual(box);
  });

  it('widens to the ratio around the subject centre', () => {
    const c = subjectCrop(box, '1:1', 1000, 1000);
    expect(c.width).toBeCloseTo(0.4);
    expect(c.height).toBeCloseTo(0.4);
    expect(c.x + c.width / 2).toBeCloseTo(0.5);
    expect(c.y + c.height / 2).toBeCloseTo(0.5);
  });

  it('uses pixel ratios on non-square pictures', () => {
    const c = subjectCrop(box, '1:1', 1000, 2000);
    expect(c.width * 1000).toBeCloseTo(c.height * 2000);
  });

  it('stays inside the picture', () => {
    const c = subjectCrop({ x: 0.85, y: 0, width: 0.15, height: 0.9 }, '16:9', 1000, 1000);
    expect(c.x).toBeGreaterThanOrEqual(0);
    expect(c.y).toBeGreaterThanOrEqual(0);
    expect(c.x + c.width).toBeLessThanOrEqual(1 + 1e-9);
    expect(c.y + c.height).toBeLessThanOrEqual(1 + 1e-9);
    expect((c.width * 1000) / (c.height * 1000)).toBeCloseTo(16 / 9);
  });
});
