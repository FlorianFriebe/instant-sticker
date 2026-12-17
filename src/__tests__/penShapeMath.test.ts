import { describe, expect, it } from '@jest/globals';
import { brushLook, MARKER, shapePoints } from '../components/EditorScreen/look/penShapeMath';

describe('penShapeMath', () => {
  it('draws the marker wider and half see-through, the pen as chosen', () => {
    expect(brushLook('pen', 8)).toEqual({ width: 8, opacity: 1 });
    expect(brushLook('marker', 8)).toEqual({ width: 8 * MARKER.widthFactor, opacity: MARKER.opacity });
  });

  it('closes a rectangle through all four corners', () => {
    expect(shapePoints('rect', 10, 20, 50, 80)).toEqual([10, 20, 50, 20, 50, 80, 10, 80, 10, 20]);
  });

  it('fits a closed ellipse into the dragged box', () => {
    const pts = shapePoints('circle', 0, 0, 100, 50);
    const xs = pts.filter((_, i) => i % 2 === 0);
    const ys = pts.filter((_, i) => i % 2 === 1);
    expect(Math.min(...xs)).toBeCloseTo(0);
    expect(Math.max(...xs)).toBeCloseTo(100);
    expect(Math.min(...ys)).toBeCloseTo(0);
    expect(Math.max(...ys)).toBeCloseTo(50);
    expect(pts[0]).toBeCloseTo(pts[pts.length - 2]!);
    expect(pts[1]).toBeCloseTo(pts[pts.length - 1]!);
  });

  it('keeps freehand points as they are', () => {
    expect(shapePoints('free', 1, 2, 3, 4)).toEqual([1, 2, 3, 4]);
  });
});
