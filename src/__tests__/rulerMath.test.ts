import { describe, expect, it } from '@jest/globals';
import {
  feedbackFor,
  magnetize,
  posFromValue,
  settlePos,
  stepCount,
  valueFromPos,
  type RulerGeometry,
} from '../components/ui/rulerMath';

const g: RulerGeometry = { min: 0, max: 12, step: 1, pitch: 10 };

describe('rulerMath', () => {
  it('maps values and positions both ways', () => {
    expect(stepCount(g)).toBe(12);
    expect(posFromValue(4, g)).toBe(40);
    expect(valueFromPos(40, g)).toBe(4);
    expect(valueFromPos(44, g)).toBe(4);
    expect(valueFromPos(46, g)).toBe(5);
  });

  it('clamps outside the range', () => {
    expect(posFromValue(-3, g)).toBe(0);
    expect(posFromValue(99, g)).toBe(120);
    expect(valueFromPos(-50, g)).toBe(0);
    expect(valueFromPos(500, g)).toBe(12);
  });

  it('avoids float noise with fractional steps', () => {
    const frac: RulerGeometry = { min: 0, max: 1, step: 0.1, pitch: 8 };
    expect(valueFromPos(24, frac)).toBe(0.3);
  });

  it('pulls positions onto nearby stops only', () => {
    expect(magnetize(38, [40], 5)).toBe(40);
    expect(magnetize(30, [40], 5)).toBe(30);
    expect(magnetize(41, [40, 42], 5)).toBe(42);
  });

  it('settles on a magnet or the nearest step', () => {
    expect(settlePos(37, [40], 5, g)).toBe(40);
    expect(settlePos(23, [80], 5, g)).toBe(20);
    expect(settlePos(-10, [], 5, g)).toBe(0);
    expect(settlePos(999, [], 5, g)).toBe(120);
  });

  it('gives the right feedback kind', () => {
    expect(feedbackFor(4, [4, 8], 0, 12)).toBe('snap');
    expect(feedbackFor(0, [4], 0, 12)).toBe('threshold');
    expect(feedbackFor(12, [4], 0, 12)).toBe('threshold');
    expect(feedbackFor(5, [4], 0, 12)).toBe('tick');
  });
});
