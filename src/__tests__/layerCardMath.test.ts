import { describe, expect, it } from '@jest/globals';
import {
  cellWidth, columnLeft, currentAlignment, nextAlignment,
} from '../components/EditorScreen/text/layerCardMath';
import { alignLayer } from '../components/EditorScreen/text/elementTransformMath';

describe('layerCardMath', () => {
  it('lines every cell up on the same 6 columns', () => {
    const w = 358;
    const one = cellWidth(w, 1, 6);
    expect(one).toBeCloseTo((358 - 30) / 6);
    expect(cellWidth(w, 2, 6)).toBeCloseTo(one * 2 + 6);
    expect(cellWidth(w, 6, 6)).toBeCloseTo(w);
    expect(columnLeft(w, 3, 6)).toBeCloseTo(cellWidth(w, 3, 6) + 6);
    expect(cellWidth(0, 1, 6)).toBe(0);
  });

  it('cycles left → middle → right → left', () => {
    expect(nextAlignment(null, 'x')).toBe('left');
    expect(nextAlignment('left', 'x')).toBe('centerX');
    expect(nextAlignment('centerX', 'x')).toBe('right');
    expect(nextAlignment('right', 'x')).toBe('left');
    expect(nextAlignment(null, 'y')).toBe('top');
    expect(nextAlignment('bottom', 'y')).toBe('top');
  });

  it('reads where the layer is aligned', () => {
    const box = { x: 0.31, y: 0.42, w: 0.3, h: 0.1 };
    expect(currentAlignment(box, 'x', 1)).toBeNull();
    expect(currentAlignment(alignLayer(box, 'right', 1), 'x', 1)).toBe('right');
    expect(currentAlignment(alignLayer(box, 'centerY', 1), 'y', 1)).toBe('centerY');
  });
});
