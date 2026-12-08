import { describe, expect, it } from '@jest/globals';
import { hexToHsl, hexToPicker, hexWithAlpha, hslToHex, normalizeHex, pickerToHex, recentToShow } from '../components/EditorScreen/color/colorMath';

describe('colorMath', () => {
  it('normalizes hex input', () => {
    expect(normalizeHex('ff6117')).toBe('#FF6117');
    expect(normalizeHex(' #abc123 ')).toBe('#ABC123');
    expect(normalizeHex('#fff')).toBeNull();
    expect(normalizeHex('zzzzzz')).toBeNull();
  });

  it('converts HSL to hex', () => {
    expect(hslToHex(0, 1, 0.5)).toBe('#FF0000');
    expect(hslToHex(120, 1, 0.5)).toBe('#00FF00');
    expect(hslToHex(240, 1, 0.5)).toBe('#0000FF');
    expect(hslToHex(0, 0, 1)).toBe('#FFFFFF');
    expect(hslToHex(-120, 1, 0.5)).toBe('#0000FF');
  });

  it('round-trips brand colours', () => {
    for (const hex of ['#FF6117', '#252525', '#EAEAEA', '#3366CC']) {
      const { h, s, l } = hexToHsl(hex);
      expect(hslToHex(h, s, l)).toBe(hex);
    }
  });

  it('maps the picker model (shade 0 = white, 1 = black)', () => {
    expect(pickerToHex(0, 0)).toBe('#FFFFFF');
    expect(pickerToHex(0, 1)).toBe('#000000');
    expect(pickerToHex(0, 0.5)).toBe('#FF0000');
    const p = hexToPicker('#FF0000');
    expect(p.hue).toBeCloseTo(0);
    expect(p.shade).toBeCloseTo(0.5);
  });

  it('adds opacity as alpha for the native renderer', () => {
    expect(hexWithAlpha('#ff6117', 1)).toBe('#FFFF6117');
    expect(hexWithAlpha('#111111', 0.5)).toBe('#80111111');
    expect(hexWithAlpha('#FFFFFF', 0)).toBe('#00FFFFFF');
    expect(hexWithAlpha('#FFFFFF', 2)).toBe('#FFFFFFFF');
  });
});

describe('recentToShow', () => {
  it('skips swatches and doubles, keeps the newest first', () => {
    expect(recentToShow(['#ff0000', '#FFFFFF', '#FF0000', '#00ff00', '#0000ff', '#123456'], ['#FFFFFF'], 3)).toEqual([
      '#ff0000',
      '#00ff00',
      '#0000ff',
    ]);
    expect(recentToShow([], ['#FFFFFF'], 3)).toEqual([]);
  });
});
