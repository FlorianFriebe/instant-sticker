/** Pure maths of the bottom nav's drop: where it is between the tabs and when it is felt. */
import { Motion } from '../../theme';
import type { ItemLayout } from '../../motion/useSlidingIndicator';

/** The native view is this much larger than the dock on every side (dp), room for spikes and wave (`NavDropView.kt`). */
export const NAV_DROP_OUTSET = 8;
/** Way of the invisible probe from the left tab to the right one (dp): its position tells the native view where the drop is. */
export const NAV_DROP_PROBE = 100;

/** Eases in softly and lands without braking hard: half S-curve, half fast start. */
export function navDropEase(t: number): number {
  'worklet';
  return 0.5 * t * t * (3 - 2 * t) + 0.5 * (1 - (1 - t) * (1 - t));
}

/** Duration (ms) of the way from `from` to `to`; a drop let go close to its tab needs less time. */
export function navDropMs(from: number, to: number): number {
  'worklet';
  const way = Math.min(1, Math.abs(to - from));
  return Motion.navDrop.ms * (0.45 + 0.55 * way);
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

/** Tab the drop hit last, until it is clearly away from it again: 0 = left, 1 = right, null = on its way. */
export type LandedOn = 0 | 1 | null;

/** What a step of the drop feels like: `land` = firm hit on the other tab, `echo` = it comes to rest. */
export function navDropBeat(before: number, now: number, landedOn: LandedOn): { beat: 'land' | 'echo' | null; landedOn: LandedOn } {
  'worklet';
  if (now === before) return { beat: null, landedOn };
  const right = now > before;
  const from = right ? before : 1 - before;
  const to = right ? now : 1 - now;
  const { landAt, echoAt, rearmAt } = Motion.navDrop;
  const side = right ? 1 : 0;
  if (landedOn !== side && from < landAt && to >= landAt) return { beat: 'land', landedOn: side };
  const left = landedOn !== null && (landedOn === 1 ? now : 1 - now) < rearmAt;
  return { beat: from < echoAt && to >= echoAt ? 'echo' : null, landedOn: left ? null : landedOn };
}

/** Places of both tabs for the native view: x and width of each, width of the row, tab height (dp). */
export function navDropTabs(items: readonly (ItemLayout | undefined)[], height: number): number[] | null {
  const [first, last] = items;
  if (items.length !== 2 || !first || !last || first.width <= 0 || last.width <= 0) return null;
  return [first.x, first.width, last.x, last.width, last.x + last.width, height];
}
