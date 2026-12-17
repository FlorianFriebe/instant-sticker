/** Covers legacy uniform rounding, independent updates and the corner order used by previews. */
import { describe, expect, it } from '@jest/globals';
import { ALL_CORNERS, mixedRadii, parseRadii, resolveRadii, roundedStyle, scaleRadii, selectedMixed, selectedRadius, updateRadii } from '../components/EditorScreen/crop/cornerRoundingMath';

describe('individual rounding', () => {
  it('changes only the selected corners and lets all corners share the same radius again', () => {
    const initial = resolveRadii(0.105);
    const next = updateRadii(initial, 0b0101, 0.2);
    expect(next).toEqual([0.2, 0.105, 0.2, 0.105]);
    expect(mixedRadii(next)).toBe(true);
    expect(selectedMixed(next, ALL_CORNERS)).toBe(true);
    expect(selectedMixed(next, 0b0101)).toBe(false);
    expect(selectedRadius(next, 0b0101)).toBe(0.2);
    expect(updateRadii(next, ALL_CORNERS, 0)).toEqual([0, 0, 0, 0]);
  });
  it('maps the clockwise corner order to the live canvas and clamps saved style values', () => {
    expect(roundedStyle(scaleRadii([0.1, 0.2, 0.3, 0], 100))).toEqual({ borderTopLeftRadius: 10, borderTopRightRadius: 20, borderBottomRightRadius: 30, borderBottomLeftRadius: 0 });
    expect(parseRadii([0.1, -1, 1, 0.3])).toEqual([0.1, 0, 0.5, 0.3]);
    expect(parseRadii([0.1, 'bad', 0, 0])).toBeUndefined();
  });
});
