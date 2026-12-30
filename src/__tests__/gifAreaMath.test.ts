import { describe, expect, it } from '@jest/globals';
import { areaAt, areaIndex, areasOf } from '../components/EditorScreen/crop/gifAreaMath';

const gif = { x: 0.1, y: 0.6, width: 0.5, height: 0.2 };
const video = { x: 0, y: 0, width: 1, height: 0.4 };
const found = { ...gif, detectedTikTokSheet: false };

describe('areas of a recording', () => {
  it('has the chosen area first and nothing to choose with one', () => {
    expect(areasOf({ ...found, others: [video] })).toEqual([gif, video]);
    expect(areasOf(found)).toEqual([]);
    expect(areasOf({ ...found, others: [] })).toEqual([]);
    expect(areasOf({ ...found, others: [gif] })).toEqual([]);
    expect(areasOf({ ...found, others: [gif, video] })).toEqual([gif, video]);
  });

  it('knows which area the crop stands on, and that a moved crop is none', () => {
    expect(areaIndex([gif, video], video)).toBe(1);
    expect(areaIndex([gif, video], { ...gif, x: gif.x + 0.001 })).toBe(0);
    expect(areaIndex([gif, video], { ...gif, x: 0.15 })).toBeNull();
  });

  it('takes the smallest area under the finger', () => {
    const inside = { x: 0.2, y: 0.1, width: 0.2, height: 0.1 };
    expect(areaAt([video, inside], 0.3, 0.15)).toEqual(inside);
    expect(areaAt([video, inside], 0.9, 0.3)).toEqual(video);
    expect(areaAt([video, inside], 0.5, 0.9)).toBeNull();
  });
});
