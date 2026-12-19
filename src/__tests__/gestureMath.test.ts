import { describe, expect, it } from '@jest/globals';
import { BackStack } from '../navigation/backStack';
import { dragFromVisible, nearestIndex, pagerDragPosition, rubberBand, swipeTarget } from '../motion/rubberBand';
import { pagerIndicatorEdges } from '../motion/useSlidingIndicator';
import { sheetRelease, toolSheetTarget } from '../components/ui/sheetMath';

describe('rubberBand', () => {
  it('resumes a sheet spring at its visible position and reverses edge resistance', () => {
    expect(dragFromVisible(65, 0, 0, 400, 400, 0.5)).toBe(65);
    expect(dragFromVisible(65, -30, 0, 400, 400, 0.5)).toBe(35);
    for (const raw of [-40, 440]) {
      const visible = rubberBand(raw, 0, 400, 400, 0.5);
      expect(dragFromVisible(visible, 0, 0, 400, 400, 0.5)).toBeCloseTo(visible);
      expect(dragFromVisible(visible, 200 - raw, 0, 400, 400, 0.5)).toBeCloseTo(200);
    }
  });

  it('continues interrupted slides and edge rebounds without rounding or double resistance', () => {
    expect(pagerDragPosition(0.42, 0.1, 2, 0.5)).toBeCloseTo(0.52);
    for (const raw of [-0.4, 1.4]) {
      const visible = rubberBand(raw, 0, 1, 1, 0.5);
      expect(pagerDragPosition(visible, 0, 2, 0.5)).toBeCloseTo(visible);
      expect(pagerDragPosition(visible, 0.5 - raw, 2, 0.5)).toBeCloseTo(0.5);
    }
  });

  it('passes values inside the range through', () => {
    expect(rubberBand(50, 0, 100, 300, 0.55)).toBe(50);
  });

  it('resists more the further it is pulled', () => {
    const a = rubberBand(120, 0, 100, 300, 0.55) - 100;
    const b = rubberBand(200, 0, 100, 300, 0.55) - 100;
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThan(20);
    expect(b).toBeLessThan(100);
    expect(b).toBeGreaterThan(a);
    expect(rubberBand(-20, 0, 100, 300, 0.55)).toBeLessThan(0);
  });
});

describe('swipeTarget / nearestIndex', () => {
  it('commits far or fast swipes and clamps', () => {
    expect(swipeTarget(1, 3, -10, 0, 100, 0.3, 500)).toBe(1);
    expect(swipeTarget(1, 3, 40, 0, 100, 0.3, 500)).toBe(2);
    expect(swipeTarget(1, 3, -10, -800, 100, 0.3, 500)).toBe(0);
    expect(swipeTarget(1, 3, 10, -800, 100, 0.3, 500)).toBe(1);
    expect(swipeTarget(2, 3, 80, 0, 100, 0.3, 500)).toBe(2);
  });

  it('finds the nearest index', () => {
    expect(nearestIndex(149, 100, 3)).toBe(1);
    expect(nearestIndex(999, 100, 3)).toBe(2);
    expect(nearestIndex(10, 0, 3)).toBe(0);
  });
});

describe('sheetRelease', () => {
  it('closes on a fast fling down or a long pull', () => {
    expect(sheetRelease(10, 2000, 400, 0.3, 800)).toBe(true);
    expect(sheetRelease(300, -2000, 400, 0.3, 800)).toBe(false);
    expect(sheetRelease(150, 0, 400, 0.3, 800)).toBe(true);
    expect(sheetRelease(50, 0, 400, 0.3, 800)).toBe(false);
  });
});

describe('toolSheetTarget', () => {
  it('keeps the previous target after interruption or cancellation', () => {
    expect(toolSheetTarget(true, false, -20, 0, 300, 0.35, 500)).toBe(true);
    expect(toolSheetTarget(false, true, 250, 1500, 300, 0.35, 500)).toBe(false);
    expect(toolSheetTarget(true, false, -20, -900, 300, 0.35, 500)).toBe(false);
    expect(toolSheetTarget(false, false, 120, 0, 300, 0.35, 500)).toBe(true);
  });
});

describe('BackStack', () => {
  it('closes the newest layer of the highest level first', () => {
    const stack = new BackStack();
    const calls: string[] = [];
    stack.push(() => (calls.push('screen'), true), 0);
    const removeSheet = stack.push(() => (calls.push('sheet'), true), 2);
    stack.push(() => (calls.push('mode'), true), 1);
    expect(stack.handleBack()).toBe(true);
    removeSheet();
    stack.handleBack();
    expect(calls).toEqual(['sheet', 'mode']);
    expect(stack.size).toBe(2);
  });

  it('falls through layers that do not handle back', () => {
    const stack = new BackStack();
    stack.push(() => false);
    expect(stack.handleBack()).toBe(false);
  });
});

describe('pagerIndicatorEdges', () => {
  const tabs = [{ x: 4, width: 100 }, { x: 110, width: 130 }];
  it('follows the same fractional page position with different tab widths', () => {
    expect(pagerIndicatorEdges(0.5, tabs)).toEqual({ left: 57, right: 172 });
    expect(pagerIndicatorEdges(-0.2, tabs)).toEqual({ left: 4, right: 104 });
    expect(pagerIndicatorEdges(1.2, tabs)).toEqual({ left: 110, right: 240 });
  });
  it('does not use missing layout measurements', () => {
    expect(pagerIndicatorEdges(0.5, [{ x: 0, width: 0 }, tabs[1]!])).toBeNull();
    expect(pagerIndicatorEdges(0, [])).toBeNull();
  });
});
