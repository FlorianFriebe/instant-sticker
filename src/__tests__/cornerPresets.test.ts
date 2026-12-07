import { describe, expect, it } from '@jest/globals';
import {
  CORNER_OWN_DEFAULT,
  CORNER_SQUARE,
  CORNER_TIKTOK,
  cornerChoice,
  isFixedCorner,
  parseOwnCorner,
} from '../components/EditorScreen/crop/cornerPresets';

describe('cornerChoice', () => {
  it('lights Eckig and TikTok on their values', () => {
    expect(cornerChoice(CORNER_SQUARE, 18)).toBe('square');
    expect(cornerChoice(CORNER_TIKTOK, 18)).toBe('tiktok');
  });
  it('lights Eigene only on the saved value', () => {
    expect(cornerChoice(18, 18)).toBe('own');
    expect(cornerChoice(12, 18)).toBeNull();
  });
});

describe('isFixedCorner', () => {
  it('is true only for Eckig and TikTok', () => {
    expect(isFixedCorner(0)).toBe(true);
    expect(isFixedCorner(10.5)).toBe(true);
    expect(isFixedCorner(11)).toBe(false);
  });
});

describe('parseOwnCorner', () => {
  it('falls back to the default', () => {
    expect(parseOwnCorner(null)).toBe(CORNER_OWN_DEFAULT);
    expect(parseOwnCorner('abc')).toBe(CORNER_OWN_DEFAULT);
  });
  it('clamps to the ruler and rounds to its steps', () => {
    expect(parseOwnCorner('99')).toBe(30);
    expect(parseOwnCorner('-4')).toBe(CORNER_OWN_DEFAULT);
    expect(parseOwnCorner('14.3')).toBe(14.5);
  });
  it('never returns a fixed value', () => {
    expect(parseOwnCorner('10.5')).toBe(CORNER_OWN_DEFAULT);
  });
});
