/** A detected frame is pulled in a few pixels on every side. */
import { describe, expect, it } from '@jest/globals';
import { insetDetectedCrop } from '../components/EditorScreen/crop/detectInset';

describe('insetDetectedCrop', () => {
  it('leaves the full picture alone', () => {
    const full = { x: 0, y: 0, width: 1, height: 1 };
    expect(insetDetectedCrop(full, 1080, 2340)).toEqual(full);
  });

  it('takes the same pixels off each side, so a square stays square', () => {
    const c = insetDetectedCrop({ x: 0.1, y: 0.2, width: 0.5, height: 500 / 2000 }, 1000, 2000);
    const wPx = c.width * 1000;
    const hPx = c.height * 2000;
    expect(wPx).toBeCloseTo(hPx);
    expect(500 - wPx).toBeCloseTo(12); // 6 px a side for a 500 px frame
    expect(c.x * 1000).toBeCloseTo(106);
  });

  it('stays between 3 and 12 px a side', () => {
    const small = insetDetectedCrop({ x: 0.1, y: 0.1, width: 0.1, height: 0.1 }, 1000, 1000);
    expect((0.1 - small.width) * 1000).toBeCloseTo(6);
    const big = insetDetectedCrop({ x: 0.01, y: 0.01, width: 0.98, height: 0.98 }, 4000, 4000);
    expect((0.98 - big.width) * 4000).toBeCloseTo(24);
  });

  it('keeps tiny frames as they are', () => {
    const tiny = { x: 0.5, y: 0.5, width: 0.01, height: 0.01 };
    expect(insetDetectedCrop(tiny, 1000, 1000)).toEqual(tiny);
  });
});
