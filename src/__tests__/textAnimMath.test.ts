import { describe, expect, it } from '@jest/globals';
import { isTextAnimated, textAnimEffect } from '../components/CropCanvas/textAnimMath';

describe('textAnimEffect', () => {
  it('keeps a still text unchanged', () => {
    expect(textAnimEffect('none', 0.3)).toEqual({ alpha: 1, rotation: 0, scale: 1, words: 1 });
    expect(textAnimEffect(undefined, 0.3)).toEqual({ alpha: 1, rotation: 0, scale: 1, words: 1 });
  });

  it('fades in over the first 40 % of the loop', () => {
    expect(textAnimEffect('fade', 0).alpha).toBe(0);
    expect(textAnimEffect('fade', 0.2).alpha).toBeCloseTo(0.5);
    expect(textAnimEffect('fade', 0.8).alpha).toBe(1);
  });

  it('wiggles by up to 8 degrees, two beats per loop', () => {
    expect(textAnimEffect('wiggle', 0.125).rotation).toBeCloseTo(8);
    expect(textAnimEffect('wiggle', 0.375).rotation).toBeCloseTo(-8);
  });

  it('pulses up to 12 % larger', () => {
    expect(textAnimEffect('pulse', 0).scale).toBeCloseTo(1);
    expect(textAnimEffect('pulse', 0.25).scale).toBeCloseTo(1.12);
  });

  it('shows the words over the first 70 % of the loop', () => {
    expect(textAnimEffect('words', 0.35).words).toBeCloseTo(0.5);
    expect(textAnimEffect('words', 0.9).words).toBe(1);
  });

  it('knows which texts move', () => {
    expect(isTextAnimated('pulse')).toBe(true);
    expect(isTextAnimated('none')).toBe(false);
    expect(isTextAnimated(undefined)).toBe(false);
  });
});
