import { useEffect, useRef } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import { cancelAnimation, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Motion } from '../theme';
import { haptic } from './haptics';
import { rubberBand } from './rubberBand';
import type { ItemLayout, SlidingIndicator } from './useSlidingIndicator';

interface DragToSelectOptions {
  indicator: SlidingIndicator;
  keys: readonly string[];
  activeKey: string;
  onSelect: (key: string) => void;
  /** Optional UI-runtime handoff from another gesture driving the indicator. */
  onGrab?: () => void;
  /** Optional, on the UI runtime: let go, the indicator settles on the item `index`. */
  onRelease?: (index: number) => void;
}

/** Index of the item whose centre is closest to `x`. */
function nearestItem(items: ItemLayout[], x: number): number {
  'worklet';
  let best = 0;
  let bestDist = Number.MAX_VALUE;
  for (let i = 0; i < items.length; i++) {
    const item = items[i]!;
    const d = Math.abs(item.x + item.width / 2 - x);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

/**
 * Horizontal drag across a tab row: the indicator follows the finger, is squeezed
 * against the row edge (never leaves it) and resists
 * past the first/last item (rubber band), ticks when it crosses onto another
 * item and snaps there on release. A quick flick moves one item further.
 * Taps still go to the items; the pan only activates after `Motion.swipeActivate`.
 */
export function useDragToSelect({ indicator, keys, activeKey, onSelect, onGrab, onRelease }: DragToSelectOptions) {
  const { items, left, right } = indicator;
  const startLeft = useSharedValue(0);
  const activationX = useSharedValue(0);
  const width = useSharedValue(0);
  const hovered = useSharedValue(0);
  const activeIndex = Math.max(0, keys.indexOf(activeKey));

  // Latest values for the JS-side callbacks.
  const latest = useRef({ keys, activeKey, onSelect, settle: indicator.settle });
  useEffect(() => {
    latest.current = { keys, activeKey, onSelect, settle: indicator.settle };
  });

  const finish = (index: number, canceled: boolean) => {
    const { keys: k, activeKey: current, onSelect: select, settle } = latest.current;
    const key = canceled ? current : k[index];
    if (key === undefined) return;
    if (key !== current) select(key);
    // Same key: the effect in useSlidingIndicator won't fire, so settle here.
    settle(key);
  };

  return usePanGesture({
    activeOffsetX: [-Motion.swipeActivate, Motion.swipeActivate],
    failOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    maxPointers: 1,
    onActivate: (e) => {
      'worklet';
      cancelAnimation(left);
      cancelAnimation(right);
      onGrab?.();
      activationX.set(e.translationX);
      startLeft.set(left.get());
      width.set(right.get() - left.get());
      hovered.set(activeIndex);
    },
    onUpdate: (e) => {
      'worklet';
      const list = items.get();
      const head = list[0];
      const tail = list[list.length - 1];
      if (!head || !tail) return;
      const first = head.x;
      const last = tail.x + tail.width - width.get();
      const span = tail.x + tail.width - first;
      const x = rubberBand(startLeft.get() + e.translationX - activationX.get(), first, last, span, Motion.rubberBand);
      // Past the first/last item the indicator never leaves the row: it is
      // squeezed against the edge instead (still with rubber-band resistance).
      left.set(Math.max(first, x));
      right.set(Math.min(tail.x + tail.width, x + width.get()));
      const idx = nearestItem(list, x + width.get() / 2);
      if (idx !== hovered.get()) {
        hovered.set(idx);
        scheduleOnRN(haptic, 'tick');
      }
    },
    onDeactivate: (e) => {
      'worklet';
      const list = items.get();
      if (list.length === 0) {
        onRelease?.(activeIndex);
        return;
      }
      let idx = hovered.get();
      const flick = Math.abs(e.velocityX) > Motion.swipeCommitVelocity * 2;
      if (flick && idx === activeIndex) {
        idx = Math.min(list.length - 1, Math.max(0, idx + (e.velocityX > 0 ? 1 : -1)));
      }
      onRelease?.(e.canceled ? activeIndex : idx);
      scheduleOnRN(finish, idx, e.canceled);
    },
  });
}
