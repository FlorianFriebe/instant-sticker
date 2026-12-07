import { describe, expect, it } from '@jest/globals';
import {
  isOriented,
  mirror,
  mirrorCrop,
  NO_ORIENTATION,
  orientationLabel,
  turnClockwise,
  turnCropClockwise,
} from '../components/EditorScreen/crop/orientMath';

const crop = { x: 0.1, y: 0.2, width: 0.3, height: 0.4 };

const close = (a: object, b: object) => {
  for (const [k, v] of Object.entries(b)) expect((a as Record<string, number>)[k]).toBeCloseTo(v as number);
};

describe('orientMath', () => {
  it('turns four times back to the start', () => {
    let o = NO_ORIENTATION;
    for (let i = 0; i < 4; i++) o = turnClockwise(o);
    expect(o).toEqual(NO_ORIENTATION);
    expect(isOriented(turnClockwise(NO_ORIENTATION))).toBe(true);
  });

  it('mirroring twice is no change', () => {
    const o = turnClockwise(NO_ORIENTATION);
    expect(mirror(mirror(o))).toEqual(o);
  });

  it('mirror after a turn inverts the turns', () => {
    expect(mirror({ turns: 1, flipH: false })).toEqual({ turns: 3, flipH: true });
  });

  it('turns a crop clockwise', () => {
    close(turnCropClockwise(crop), { x: 0.4, y: 0.1, width: 0.4, height: 0.3 });
  });

  it('four crop turns give the same crop', () => {
    let c = crop;
    for (let i = 0; i < 4; i++) c = turnCropClockwise(c);
    close(c, crop);
  });

  it('mirrors a crop', () => {
    close(mirrorCrop(crop), { x: 0.6, y: 0.2, width: 0.3, height: 0.4 });
  });

  it('labels the orientation', () => {
    expect(orientationLabel(NO_ORIENTATION)).toBe('0°');
    expect(orientationLabel({ turns: 3, flipH: true })).toBe('270° ⇆');
  });
});
