import { describe, expect, it } from '@jest/globals';
import { recordGesture, recordTime } from '../components/EditorScreen/sound/recordMath';

describe('recordGesture', () => {
  it('keeps holding for small moves', () => {
    expect(recordGesture(-30, -20)).toBe('hold');
    expect(recordGesture(40, 10)).toBe('hold');
  });
  it('throws away on a slide to the left', () => {
    expect(recordGesture(-100, -10)).toBe('cancel');
  });
  it('locks on a slide up', () => {
    expect(recordGesture(-10, -80)).toBe('lock');
    // Mostly sideways wins over a little up.
    expect(recordGesture(-120, -75)).toBe('cancel');
  });
});

describe('recordTime', () => {
  it('shows minutes, seconds and tenths', () => {
    expect(recordTime(4234)).toBe('0:04,2');
    expect(recordTime(61_050)).toBe('1:01,0');
    expect(recordTime(-5)).toBe('0:00,0');
  });
});
