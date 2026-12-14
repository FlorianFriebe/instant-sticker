import { describe, expect, it } from '@jest/globals';
import { boxBounds, snapMove, SNAP_DP } from '../components/CropCanvas/snapMath';

const W = 400;
const H = 400;
const px = (n: number) => n / W;

describe('snapMove', () => {
  it('catches the middle of the picture', () => {
    const r = snapMove({ x: 0.5 + px(5), y: 0.3, w: 0.2, h: 0.1 }, [], W, H);
    expect(r.box.x).toBeCloseTo(0.5);
    expect(r.lines.x).toEqual([0.5]);
    expect(r.lines.y).toEqual([]);
  });

  it('catches the edge of the picture with its own edge', () => {
    const r = snapMove({ x: 0.1 + px(4), y: 0.5 + px(30), w: 0.2, h: 0.1 }, [], W, H);
    expect(r.box.x).toBeCloseTo(0.1);
    expect(r.lines.x).toEqual([0]);
  });

  it('catches the edge of another element', () => {
    const other = { x: 0.3, y: 0.7, w: 0.2, h: 0.2 };
    // Its bottom lands on the other's top (0.6); its top then also sits on the middle (0.5).
    const r = snapMove({ x: 0.75, y: 0.55 + px(5), w: 0.2, h: 0.1 }, [other], W, H);
    expect(r.box.y).toBeCloseTo(0.55);
    expect(r.lines.y).toEqual([0.5, 0.6]);
  });

  it('does nothing when farther than the snap distance', () => {
    const box = { x: 0.5 + px(SNAP_DP + 2), y: 0.5 + px(SNAP_DP + 2), w: 0.1, h: 0.1 };
    const r = snapMove(box, [], W, H);
    expect(r.box).toEqual(box);
    expect(r.lines).toEqual({ x: [], y: [] });
  });
});

describe('boxBounds', () => {
  it('widens a turned box', () => {
    const b = boxBounds({ x: 0.5, y: 0.5, w: 0.4, h: 0.1, r: 90 }, W, H);
    expect(b.right - b.left).toBeCloseTo(0.1);
    expect(b.bottom - b.top).toBeCloseTo(0.4);
  });
});
