/** Picture glide when the tool sheet folds or opens. */
import { describe, expect, it } from '@jest/globals';
import { boxGlideFrom } from '../components/CropCanvas/boxGlideMath';

describe('boxGlideFrom', () => {
  it('draws the new box exactly where the old one was', () => {
    const prev = { left: 50, top: 20, width: 300, height: 300 };
    const next = { left: 0, top: 20, width: 400, height: 400 };
    const g = boxGlideFrom(prev, next, 400, 400, 440)!;
    const cx = 200;
    const cy = 220;
    const map = (x: number, y: number) => [cx + g.scale * (x - cx) + g.dx, cy + g.scale * (y - cy) + g.dy];
    expect(map(next.left, next.top)[0]).toBeCloseTo(prev.left);
    expect(map(next.left, next.top)[1]).toBeCloseTo(prev.top);
    const [r, b] = map(next.left + next.width, next.top + next.height);
    expect(r).toBeCloseTo(prev.left + prev.width);
    expect(b).toBeCloseTo(prev.top + prev.height);
  });

  it('skips the first layout, width changes and tiny moves', () => {
    const box = { left: 0, top: 0, width: 100, height: 100 };
    expect(boxGlideFrom(null, box, 100, 100, 100)).toBeNull();
    expect(boxGlideFrom(box, { ...box, width: 200, height: 200 }, 100, 200, 300)).toBeNull();
    expect(boxGlideFrom(box, { ...box, top: 1 }, 100, 100, 102)).toBeNull();
  });
});
