/** Pure maths of the bottom nav's drop: where it is between the tabs and when it is felt. */
import { Motion } from '../../theme';
import type { ItemLayout } from '../../motion/useSlidingIndicator';

/** The native view is this much larger than the dock on every side (dp), so its soft edge is never cut off (`NavDropView.kt`). */
export const NAV_DROP_OUTSET = 8;
/** Way of the invisible probe from the left tab to the right one (dp): its position tells the native view where the drop is. */
export const NAV_DROP_PROBE = 100;

/** Sets off at once, eases in softly and arrives without braking hard. */
export function navDropEase(t: number): number {
  'worklet';
  const soft = 0.5 * t * t * (3 - 2 * t) + 0.5 * (1 - (1 - t) * (1 - t));
  return 0.3 * t + 0.7 * soft;
}

/** Duration (ms) of the way from `from` to `to`; a drop let go close to its tab needs less time. */
export function navDropMs(from: number, to: number): number {
  'worklet';
  return Motion.navDrop.ms * Math.max(0.4, Math.min(1, Math.abs(to - from)));
}

/** 0 = marker behind the first tab, 1 = behind the last one; exact inverse of `pagerIndicatorEdges` for two tabs. */
export function edgesToPosition(left: number, right: number, items: readonly ItemLayout[]): number | null {
  'worklet';
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last || first === last || first.width <= 0 || last.width <= 0) return null;
  const a = Math.max(0, left - first.x) / (last.x - first.x);
  const b = Math.max(0, last.x + last.width - right) / (last.x + last.width - first.x - first.width);
  return a + b > 0 ? a / (a + b) : null;
}

/** Tab the drop arrived at last, until it is clearly away from it again: 0 = left, 1 = right, null = on its way. */
export type LandedOn = 0 | 1 | null;

/** Whether the step from `before` to `now` is the arrival on a tab (felt once), and on which one. */
export function navDropLanding(before: number, now: number, landedOn: LandedOn): { landed: boolean; landedOn: LandedOn } {
  'worklet';
  if (now === before) return { landed: false, landedOn };
  const right = now > before;
  const from = right ? before : 1 - before;
  const to = right ? now : 1 - now;
  const { landAt, rearmAt } = Motion.navDrop;
  const side = right ? 1 : 0;
  if (landedOn !== side && from < landAt && to >= landAt) return { landed: true, landedOn: side };
  const left = landedOn !== null && (landedOn === 1 ? now : 1 - now) < rearmAt;
  return { landed: false, landedOn: left ? null : landedOn };
}

/** Places of both tabs for the native view: x and width of each, width of the row, tab height (dp). */
export function navDropTabs(items: readonly (ItemLayout | undefined)[], height: number): number[] | null {
  const [first, last] = items;
  if (items.length !== 2 || !first || !last || first.width <= 0 || last.width <= 0) return null;
  return [first.x, first.width, last.x, last.width, last.x + last.width, height];
}
