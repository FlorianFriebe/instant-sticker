/** Moves the bottom nav's drop: one position for tap, drag and page swipe, plus its haptics. */
import { useCallback, useEffect } from 'react';
import { useAnimatedReaction, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic, type SlidingIndicator } from '../../motion';
import { pagerIndicatorEdges } from '../../motion/useSlidingIndicator';
import { edgesToPosition, navDropBeat, navDropEase, navDropMs, type LandedOn } from './navDropMath';

interface NavDropOptions {
  activeIndex: number;
  indicator: SlidingIndicator;
  /** After a page swipe the drop follows the pages until the nav is touched. */
  pagerPosition?: SharedValue<number>;
  pagerFollowing?: SharedValue<boolean>;
}

export function useNavDrop({ activeIndex, indicator, pagerPosition, pagerFollowing }: NavDropOptions) {
  const { left, right, items } = indicator;
  const position = useSharedValue(activeIndex);
  /** Open tab as the app knows it, and the tab the drop is on its way to. */
  const target = useSharedValue(activeIndex);
  const heading = useSharedValue(activeIndex);
  const dragging = useSharedValue(false);
  /** Only a switch made by the finger vibrates, not one the app makes by itself. */
  const felt = useSharedValue(false);
  const landedOn = useSharedValue<LandedOn>(null);

  const slide = useCallback(
    (index: number) => {
      'worklet';
      heading.set(index);
      position.set(withTiming(index, { duration: navDropMs(position.get(), index), easing: navDropEase }));
    },
    [heading, position],
  );

  useEffect(() => {
    target.set(activeIndex);
  }, [activeIndex, target]);

  // The app opened the other tab by itself (tap and release are already on their way there).
  useAnimatedReaction(
    () => (pagerFollowing?.get() || dragging.get() ? null : target.get()),
    (index) => {
      if (index === null || index === heading.get()) return;
      felt.set(false);
      slide(index);
    },
  );

  useAnimatedReaction(
    () => (pagerFollowing?.get() && pagerPosition ? pagerPosition.get() : null),
    (page) => {
      if (page === null) return;
      felt.set(true);
      heading.set(Math.round(page));
      position.set(Math.max(0, Math.min(1, page)));
    },
  );

  useAnimatedReaction(
    () => (dragging.get() ? edgesToPosition(left.get(), right.get(), items.get()) : null),
    (at) => {
      if (at !== null) position.set(at);
    },
  );

  useAnimatedReaction(
    () => position.get(),
    (now, before) => {
      if (before === null) return;
      const { beat, landedOn: next } = navDropBeat(before, now, landedOn.get());
      landedOn.set(next);
      if (beat && felt.get()) scheduleOnRN(haptic, beat === 'land' ? 'snap' : 'tick');
    },
  );

  /** A tab was tapped: the drop sets off at once. */
  const tap = (index: number) => {
    pagerFollowing?.set(false);
    target.set(index);
    felt.set(true);
    haptic('tick');
    slide(index);
  };

  /** The marker was grabbed: the finger takes over exactly where the drop is now. */
  const grab = () => {
    'worklet';
    pagerFollowing?.set(false);
    const edges = pagerIndicatorEdges(position.get(), items.get());
    if (edges) {
      left.set(edges.left);
      right.set(edges.right);
    }
    felt.set(true);
    dragging.set(true);
  };

  /** Let go: the drop flows on to `index`. */
  const release = (index: number) => {
    'worklet';
    target.set(index);
    dragging.set(false);
    slide(index);
  };

  return { position, tap, grab, release };
}
