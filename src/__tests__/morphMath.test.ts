/** A page or picture growing out of its tile: start, end and what stays visible on the way. */
import { describe, expect, it } from '@jest/globals';
import { heroPictureRect } from '../components/EditorScreen/heroMath';
import { isOnPage, morphAt, morphOpacity, pageTop } from '../motion/morphMath';

const TILE = { x: 12, y: 476, width: 118, height: 118 };
const W = 390;
const H = 735;
const PICTURE = { mediaWidth: 540, mediaHeight: 1100, reservedBottom: 363, padTop: 0, padBottom: 0 };

/** Where the focus part of the content lies on the page at `p`. */
function focusOnPage(p: number, focus: { x: number; y: number; width: number; height: number }) {
  const m = morphAt(p, TILE, W, H, focus);
  const x = (px: number) => m.clip.left + m.translateX + W / 2 + (px - W / 2) * m.scale;
  const y = (py: number) => m.clip.top + m.translateY + H / 2 + (py - H / 2) * m.scale;
  return { left: x(focus.x), top: y(focus.y), right: x(focus.x + focus.width), bottom: y(focus.y + focus.height), clip: m.clip };
}

describe('morphAt', () => {
  const picture = heroPictureRect(W, H, PICTURE);

  it('ends at full size in place', () => {
    const m = morphAt(1, TILE, W, H, picture);
    expect(m.clip).toEqual({ left: 0, top: 0, width: W, height: H });
    expect([m.translateX, m.translateY, m.scale].map((v) => Math.round(v * 1000) / 1000)).toEqual([0, 0, 1]);
  });

  it('starts with the picture filling the tile, centred', () => {
    const at = focusOnPage(0, picture);
    expect((at.left + at.right) / 2).toBeCloseTo(TILE.x + TILE.width / 2);
    expect((at.top + at.bottom) / 2).toBeCloseTo(TILE.y + TILE.height / 2);
    expect(at.right - at.left).toBeCloseTo(TILE.width);
    expect(at.bottom - at.top).toBeGreaterThanOrEqual(TILE.height);
  });

  it('keeps the picture inside the visible part all the way (it used to slide out halfway)', () => {
    for (let p = 0; p <= 1; p += 0.1) {
      const at = focusOnPage(p, picture);
      const middle = (at.top + at.bottom) / 2;
      expect(middle).toBeGreaterThan(at.clip.top);
      expect(middle).toBeLessThan(at.clip.top + at.clip.height);
    }
  });

  it('shows a pack page at its full width at every size', () => {
    const top = pageTop(TILE, W);
    for (const p of [0, 0.3, 0.7, 1]) {
      const at = focusOnPage(p, top);
      expect(at.left).toBeCloseTo(at.clip.left);
      expect(at.right).toBeCloseTo(at.clip.left + at.clip.width);
      expect(at.top).toBeCloseTo(at.clip.top);
    }
  });
});

it('fades only close to the tile', () => {
  expect(morphOpacity(0)).toBe(0);
  expect(morphOpacity(0.1)).toBeCloseTo(0.5);
  expect(morphOpacity(0.5)).toBe(1);
});

it('knows a card that was scrolled away', () => {
  expect(isOnPage(TILE, W, H)).toBe(true);
  expect(isOnPage({ ...TILE, y: 900 }, W, H)).toBe(false);
  expect(isOnPage({ ...TILE, x: -390 }, W, H)).toBe(false);
});

it('leaves out the room under the tool sheet', () => {
  const rect = heroPictureRect(W, H, PICTURE);
  expect(rect.y + rect.height).toBeLessThan(H - PICTURE.reservedBottom);
  expect(rect.width / rect.height).toBeCloseTo(540 / 1100);
});
