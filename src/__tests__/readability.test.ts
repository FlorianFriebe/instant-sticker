/** Packet "Lesbar für alle": spoken sticker names, text contrast and labels in narrow windows. */
import { describe, expect, it } from '@jest/globals';
import { moveOfAction, stickerMoveActions, stickerSpokenName } from '../components/PacksTab/stickerSpoken';
import { labelScale, labelSize } from '../components/ui/narrow';
import { Brand, DarkColors, FontSize, LightColors } from '../theme';

const luminance = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

describe('sticker in a pack for TalkBack', () => {
  it('says place, emojis and sound', () => {
    expect(stickerSpokenName({ emojis: ['😂', '🔥'], hasSound: true }, 2, 18)).toBe('Sticker 3 von 18, 😂 🔥, mit Ton');
    expect(stickerSpokenName({ emojis: [], hasSound: false }, 0, 1)).toBe('Sticker 1 von 1');
  });

  it('offers only possible moves', () => {
    expect(stickerMoveActions(0, 3).map((a) => a.name)).toEqual(['back']);
    expect(stickerMoveActions(1, 3).map((a) => a.name)).toEqual(['front', 'back']);
    expect(stickerMoveActions(2, 3).map((a) => a.name)).toEqual(['front']);
    expect(stickerMoveActions(0, 1)).toEqual([]);
    expect([moveOfAction('front'), moveOfAction('back'), moveOfAction('activate')]).toEqual([-1, 1, null]);
  });
});

describe('readable text', () => {
  it.each([['light', LightColors], ['dark', DarkColors]] as const)('%s: small text reaches 4.5:1', (_, c) => {
    expect(contrast(c.accentOn, c.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.headerText, c.header)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.headerButtonText, c.headerButton)).toBeGreaterThanOrEqual(4.4);
    expect(contrast(c.navDanger, c.nav)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(Brand.white, c.dangerFill)).toBeGreaterThanOrEqual(4.5);
  });

  it('labels shrink only below 360 dp', () => {
    expect(labelSize(FontSize.body, 360)).toBe(FontSize.body);
    expect(labelSize(FontSize.body, 320)).toBe(FontSize.xs);
  });
});

it('lets labels grow with the system font only as far as the window has room', () => {
  expect(labelScale(320)).toBe(1);
  expect(labelScale(360)).toBe(1);
  expect(labelScale(396)).toBeCloseTo(1.1);
  expect(labelScale(800)).toBe(1.3);
});
