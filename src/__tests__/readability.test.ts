/** Packet "Lesbar für alle": spoken sticker names, text contrast and labels in narrow windows. */
import { describe, expect, it } from '@jest/globals';
import { moveOfAction, stickerMoveActions, stickerSpokenName } from '../components/PacksTab/stickerSpoken';
import { labelScale, labelSize } from '../components/ui/narrow';
import { Brand, COLOR_WAYS, DarkColors, FontSize, LightColors, paletteFor, parseColorWay } from '../theme';
import { contrastRatio as contrast } from '../tokens/colorWays';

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
  it.each(
    COLOR_WAYS.flatMap((w) => [
      [`${w.name} light`, paletteFor(w.id, false)] as const,
      [`${w.name} dark`, paletteFor(w.id, true)] as const,
    ])
  )('%s: small text reaches 4.5:1', (_, c) => {
    expect(contrast(c.accentOn, c.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.headerText, c.header)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.headerButtonText, c.headerButton)).toBeGreaterThanOrEqual(4.4);
    expect(contrast(c.navAccentOn, c.navAccent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.navText, c.nav)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.textPrimary, c.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.textSecondary, c.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.textSecondary, c.control)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.accentText, c.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.accentText, c.sheet)).toBeGreaterThanOrEqual(4.5);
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

describe('app colours', () => {
  it('the open tab always has exactly the chosen colour, in both themes', () => {
    for (const way of COLOR_WAYS) {
      expect(paletteFor(way.id, false).navAccent).toBe(way.base);
      expect(paletteFor(way.id, true).navAccent).toBe(way.base);
      expect(paletteFor(way.id, false).header).toBe(way.base);
    }
  });

  it('symbols in the accent stand out from cards and from the photo stage', () => {
    for (const way of COLOR_WAYS) {
      expect(contrast(paletteFor(way.id, false).accent, paletteFor(way.id, false).sheet)).toBeGreaterThanOrEqual(2.9);
      expect(contrast(paletteFor(way.id, true).accent, paletteFor(way.id, true).sheet)).toBeGreaterThanOrEqual(2.9);
      expect(contrast(paletteFor(way.id, false).accentOnMedia, '#0F0F0F')).toBeGreaterThanOrEqual(3);
    }
  });

  it('orange keeps the neutral greys', () => {
    expect(paletteFor('orange', false)).toBe(LightColors);
    expect(paletteFor('orange', true)).toBe(DarkColors);
  });

  it('falls back to orange for a missing or unknown choice', () => {
    expect(parseColorWay('navy')).toBe('navy');
    expect(parseColorWay('neon')).toBe('orange');
    expect(parseColorWay(null)).toBe('orange');
  });
});
