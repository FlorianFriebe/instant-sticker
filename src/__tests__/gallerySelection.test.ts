import { describe, expect, it } from '@jest/globals';
import { canMakeSlideshow, dragSelection, edgeStrength, gridIndexAt, MAX_GALLERY_SELECTION, pickedLabel, toggleSelected } from '../components/CreateTab/gallerySelection';

describe('toggleSelected', () => {
  it('keeps tap order and removes on second tap', () => {
    expect(toggleSelected(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleSelected(['a', 'b'], 'a')).toEqual(['b']);
  });

  it('stops at the limit', () => {
    const full = Array.from({ length: MAX_GALLERY_SELECTION }, (_, i) => `i${i}`);
    expect(toggleSelected(full, 'x')).toBe(full);
  });
});

describe('gridIndexAt', () => {
  const g = { top: 100, left: 16, pitch: 110, tileSize: 102, columns: 3, count: 7 };
  it('finds the tile under the finger', () => {
    expect(gridIndexAt(20, 105, g)).toBe(0);
    expect(gridIndexAt(16 + 110 * 2 + 5, 100 + 110 + 5, g)).toBe(5);
  });
  it('is null above the grid, left of it or past the last item', () => {
    expect(gridIndexAt(20, 50, g)).toBeNull();
    expect(gridIndexAt(5, 150, g)).toBeNull();
    expect(gridIndexAt(16 + 110 + 5, 100 + 220 + 5, g)).toBeNull();
    expect(gridIndexAt(16 + 330 + 5, 105, g)).toBeNull();
  });
});

describe('dragSelection', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];
  it('adds the range from the anchor outwards, keeping earlier picks first', () => {
    expect(dragSelection(['e'], ids, 1, 3, true)).toEqual(['e', 'b', 'c', 'd']);
    expect(dragSelection([], ids, 3, 1, true)).toEqual(['d', 'c', 'b']);
  });
  it('removes the range when the drag started on a picked tile', () => {
    expect(dragSelection(['a', 'b', 'c', 'e'], ids, 1, 2, false)).toEqual(['a', 'e']);
  });
  it('dragging back shrinks the range again (base stays untouched)', () => {
    const base = ['a'];
    expect(dragSelection(base, ids, 1, 4, true)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(dragSelection(base, ids, 1, 2, true)).toEqual(['a', 'b', 'c']);
  });
  it('stops at the limit', () => {
    const many = Array.from({ length: MAX_GALLERY_SELECTION + 5 }, (_, i) => `i${i}`);
    expect(dragSelection([], many, 0, many.length - 1, true)).toHaveLength(MAX_GALLERY_SELECTION);
  });
});

describe('pickedLabel', () => {
  it('uses singular for one', () => {
    expect(pickedLabel(1)).toBe('1 Foto');
    expect(pickedLabel(5)).toBe('5 Fotos');
  });
});

describe('edgeStrength', () => {
  it('is zero in the middle and grows towards the edges', () => {
    expect(edgeStrength(300, 600, 64)).toBe(0);
    expect(edgeStrength(0, 600, 64)).toBe(-1);
    expect(edgeStrength(32, 600, 64)).toBeCloseTo(-0.5);
    expect(edgeStrength(600 - 16, 600, 64)).toBeCloseTo(0.75);
    expect(edgeStrength(700, 600, 64)).toBe(1);
  });
});

describe('canMakeSlideshow', () => {
  it('takes 2 to 10 still photos only', () => {
    expect(canMakeSlideshow(['static'])).toBe(false);
    expect(canMakeSlideshow(['static', 'static'])).toBe(true);
    expect(canMakeSlideshow(Array(10).fill('static'))).toBe(true);
    expect(canMakeSlideshow(Array(11).fill('static'))).toBe(false);
    expect(canMakeSlideshow(['static', 'video'])).toBe(false);
  });
});
