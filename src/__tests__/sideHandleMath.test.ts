import { describe, expect, it } from '@jest/globals';
import { foldDecision } from '../components/ui/sideHandleMath';

describe('foldDecision', () => {
  const W = 464;
  it('moves the panel across when dragged far inward', () => {
    expect(foldDecision(200, false, true, W, 140, 48)).toBe('switch');
  });
  it('folds when pushed toward the edge past a third of the panel', () => {
    expect(foldDecision(-200, false, true, W, 140, 48)).toBe('toggle');
    expect(foldDecision(-100, false, true, W, 140, 48)).toBe('none');
  });
  it('uses the fixed distance where the panel has no width', () => {
    expect(foldDecision(-60, false, true, 0, 140, 48)).toBe('toggle');
  });
  it('opens a folded panel when dragged inward', () => {
    expect(foldDecision(60, true, true, W, 140, 48)).toBe('toggle');
    expect(foldDecision(-60, true, true, W, 140, 48)).toBe('none');
  });
  it('never folds a panel that cannot fold', () => {
    expect(foldDecision(-300, false, false, W, 140, 48)).toBe('none');
  });
});
