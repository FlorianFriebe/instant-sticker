import { describe, expect, it } from '@jest/globals';
import { edgesToPosition, navDropEase, navDropLanding, navDropMs, navDropTabs, type LandedOn } from '../components/NavDrop/navDropMath';
import { pagerIndicatorEdges } from '../motion/useSlidingIndicator';
import { Motion } from '../theme';

const items = [
  { x: 0, width: 131 },
  { x: 137, width: 111 },
];

function landings(path: number[]) {
  let count = 0;
  let landedOn: LandedOn = null;
  for (let i = 1; i < path.length; i++) {
    const step = navDropLanding(path[i - 1]!, path[i]!, landedOn);
    landedOn = step.landedOn;
    if (step.landed) count++;
  }
  return count;
}

describe('navDropEase', () => {
  it('runs from 0 to 1 without ever going back', () => {
    expect(navDropEase(0)).toBe(0);
    expect(navDropEase(1)).toBe(1);
    for (let t = 0; t < 1; t += 0.05) expect(navDropEase(t + 0.05)).toBeGreaterThan(navDropEase(t));
  });

  it('takes the full time for the whole way and less for the rest of it', () => {
    expect(navDropMs(0, 1)).toBeCloseTo(Motion.navDrop.ms);
    expect(navDropMs(0.8, 1)).toBeLessThan(Motion.navDrop.ms * 0.6);
  });
});

describe('edgesToPosition', () => {
  it('is the inverse of the pill edges', () => {
    for (const at of [0, 0.25, 0.5, 0.9, 1]) {
      const edges = pagerIndicatorEdges(at, items)!;
      expect(edgesToPosition(edges.left, edges.right, items)).toBeCloseTo(at);
    }
  });

  it('knows nothing before both tabs are measured', () => {
    expect(edgesToPosition(0, 10, [])).toBeNull();
    expect(edgesToPosition(0, 10, [items[0]!, { x: 0, width: 0 }])).toBeNull();
  });
});

describe('navDropLanding', () => {
  it('is felt once per arrival, in both directions', () => {
    expect(landings([0, 0.3, 0.65, 0.9, 0.99, 1])).toBe(1);
    expect(landings([0, 1, 0])).toBe(2);
    expect(landings([1, 0.7, 0.35, 0.1, 0.01, 0])).toBe(1);
  });

  it('does not rattle while a finger trembles around the arrival', () => {
    expect(landings([0.4, 0.99, 0.97, 1, 0.98, 1])).toBe(1);
  });

  it('stays quiet at rest', () => {
    expect(landings([1, 1, 1])).toBe(0);
  });
});

describe('navDropTabs', () => {
  it('describes both tabs for the native view', () => {
    expect(navDropTabs(items, 48)).toEqual([0, 131, 137, 111, 248, 48]);
    expect(navDropTabs([items[0], undefined], 48)).toBeNull();
  });
});
