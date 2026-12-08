import { describe, expect, it } from '@jest/globals';
import { parsePalette, withSlot } from '../components/EditorScreen/color/paletteMath';

const DEFAULTS = ['#FFFFFF', '#111111', '#FF6117'];

describe('paletteMath', () => {
  it('keeps the defaults without a stored list', () => {
    expect(parsePalette(null, DEFAULTS)).toEqual(DEFAULTS);
    expect(parsePalette('kaputt', DEFAULTS)).toEqual(DEFAULTS);
    expect(parsePalette('{"a":1}', DEFAULTS)).toEqual(DEFAULTS);
  });

  it('takes valid stored squares and fills the rest with defaults', () => {
    expect(parsePalette('["#00ff00", 5, "nope"]', DEFAULTS)).toEqual(['#00FF00', '#111111', '#FF6117']);
    expect(parsePalette('["#000000","#000000","#000000","#000000"]', DEFAULTS)).toHaveLength(3);
  });

  it('changes one square', () => {
    expect(withSlot(DEFAULTS, 1, 'abcdef')).toEqual(['#FFFFFF', '#ABCDEF', '#FF6117']);
  });

  it('ignores bad squares and colours', () => {
    expect(withSlot(DEFAULTS, 5, '#ABCDEF')).toBe(DEFAULTS);
    expect(withSlot(DEFAULTS, 0, 'blau')).toBe(DEFAULTS);
  });
});
