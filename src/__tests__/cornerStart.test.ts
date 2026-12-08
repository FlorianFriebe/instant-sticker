import { describe, expect, it } from '@jest/globals';
import { startCornerRatio } from '../components/EditorScreen/crop/cornerStart';

describe('startCornerRatio', () => {
  it('maps the choice to a share of the shorter side', () => {
    expect(startCornerRatio('square', 18)).toBe(0);
    expect(startCornerRatio('tiktok', 18)).toBeCloseTo(0.105);
    expect(startCornerRatio('own', 18)).toBeCloseTo(0.18);
  });
});
