/** Verifies crop-relative alignment, angle wrapping, and precision-field number entry. */
import { describe, expect, it } from '@jest/globals';
import { alignLayer, turnLayer } from '../components/EditorScreen/text/elementTransformMath';
import { parseRulerInput } from '../components/ui/rulerMath';

describe('layer precision', () => {
  const box = { x: 0.4, y: 0.6, w: 0.4, h: 0.2 };

  it('aligns the rotated visual bounds to the crop at its actual aspect ratio', () => {
    const turned = { ...box, r: 90 };
    expect(alignLayer(turned, 'right', 2).x).toBeCloseTo(0.95);
    expect(alignLayer(turned, 'top', 2).y).toBeCloseTo(0.4);
    expect(alignLayer(box, 'centerY', 2).y).toBe(0.5);
  });

  it('keeps quarter-turns inside the signed angle range', () => {
    expect(turnLayer({ ...box, r: 140 }).r).toBe(-130);
    expect(turnLayer({ ...box, r: -90 }).r).toBe(0);
  });

  it('reads decimals and clamps typed values, preserving the old value on invalid input', () => {
    expect(parseRulerInput(' 12,5 ', 0, 100)).toBe(12.5);
    expect(parseRulerInput('-200', -180, 180)).toBe(-180);
    expect(parseRulerInput('', 0, 100)).toBeUndefined();
    expect(parseRulerInput('21 %', 0, 100)).toBeUndefined();
  });
});
