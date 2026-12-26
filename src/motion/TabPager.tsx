import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture, type PanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Motion } from '../theme';
import { glide } from './glide';
import { haptic } from './haptics';
import { pagerDragPosition, swipeTarget } from './rubberBand';

/**
 * The pager's swipe, for horizontal scroll rows inside a page: pass it as
 * `block` on a gesture-handler ScrollView so the row scrolls instead of the page.
 */
const PagerGestureContext = createContext<PanGesture | undefined>(undefined);
export const usePagerGesture = () => useContext(PagerGestureContext);

interface PagerPlace {
  index: number;
  position: SharedValue<number>;
  width: SharedValue<number>;
}

/** Where the page stands in the pager, for a part of it that stays in place on the screen (the header's surface). */
const PagerPlaceContext = createContext<PagerPlace | null>(null);
export const usePagerPlace = () => useContext(PagerPlaceContext);

interface TabPagerProps<K extends string> {
  /** Left-to-right order of the pages. */
  keys: readonly K[];
  active: K;
  /** A swipe was released towards another page (the slide still runs). */
  onSelect: (key: K) => void;
  /**
   * The slide to `key` has finished. Heavy work for a page change (reloading, redrawing)
   * belongs here, so it never competes with the moving pages.
   */
  onSettled?: (key: K) => void;
  /** `isActive` turns over only once the slide has finished (see `onSettled`). */
  renderPage: (key: K, isActive: boolean) => React.ReactNode;
  /**
   * Drawn behind all pages and fixed in place, e.g. one header surface that
   * morphs between the pages. `position` is the pager position in pages.
   */
  renderBackdrop?: (position: SharedValue<number>) => React.ReactNode;
  /** A fixed sibling (e.g. bottom navigation) that can follow content swipes. */
  renderOverlay?: (position: SharedValue<number>, following: SharedValue<boolean>) => React.ReactNode;
  /** false = the page swipe is off (e.g. while a selection is open); tapping a tab still works. Default true. */
  swipeEnabled?: boolean;
  /** Nobody sees the pages (the editor covers them): a new `active` page is there at once, without a slide. */
  covered?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Main tabs side by side: switching slides the whole visible screen (header
 * included) to the side and the next one follows right behind it. A horizontal
 * swipe anywhere drags the pages along, with resistance past the first and last
 * page; a tap on a tab and a released swipe both end on `glide()`.
 * All pages stay mounted, so each keeps its scroll position.
 */
export function TabPager<K extends string>({
  keys,
  active,
  onSelect,
  onSettled,
  renderPage,
  renderBackdrop,
  renderOverlay,
  swipeEnabled = true,
  covered = false,
  style,
}: TabPagerProps<K>) {
  const activeIndex = Math.max(0, keys.indexOf(active));
  /** The page the last slide ended on: pages hear about a change only after it. */
  const [settled, setSettled] = useState(active);
  const settledRef = useRef(active);
  const width = useSharedValue(0);
  /** Current position in pages (0 = first page fully visible). */
  const position = useSharedValue(activeIndex);
  const start = useSharedValue(activeIndex);
  const dragOrigin = useSharedValue(activeIndex);
  const activationX = useSharedValue(0);
  const passed = useSharedValue(false);
  const following = useSharedValue(false);

  /** Index the pages are gliding to (or rest at). */
  const heading = useSharedValue(activeIndex);

  const latest = useRef({ keys, active, onSelect, onSettled });
  useEffect(() => {
    latest.current = { keys, active, onSelect, onSettled };
  });

  const finish = (index: number) => {
    const { keys: k, active: current, onSettled: done } = latest.current;
    const key = k[index];
    // A newer slide already started: only its end counts.
    if (key === undefined || key !== current || key === settledRef.current) return;
    settledRef.current = key;
    setSettled(key);
    done?.(key);
  };

  /** Slides to `index` and reports the page once it rests there. */
  const slideTo = (index: number) => {
    'worklet';
    heading.set(index);
    position.set(
      glide(index, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(finish, index);
      })
    );
  };

  useEffect(() => {
    if (covered) {
      following.set(false);
      heading.set(activeIndex);
      position.set(activeIndex);
      finish(activeIndex);
      return;
    }
    // A released swipe already glides there: starting again would restart the curve.
    if (heading.get() === activeIndex && position.get() === activeIndex) {
      finish(activeIndex);
      return;
    }
    if (heading.get() !== activeIndex) {
      // Not a swipe: the overlay moves on its own.
      following.set(false);
      slideTo(activeIndex);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- slideTo/finish read refs and shared values only
  }, [activeIndex]);

  const settleOn = (index: number) => {
    const { keys: k, active: current, onSelect: select } = latest.current;
    const key = k[index];
    if (key !== undefined && key !== current) select(key);
  };

  const count = keys.length;
  const pan = usePanGesture({
    enabled: swipeEnabled,
    activeOffsetX: [-Motion.swipeActivate, Motion.swipeActivate],
    failOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    // A second finger (pinch-zoom in the gallery) cancels the swipe: two fingers never move the page.
    maxPointers: 1,
    onActivate: (e) => {
      'worklet';
      cancelAnimation(position);
      following.set(true);
      dragOrigin.set(position.get());
      activationX.set(e.translationX);
      // A short interrupted swipe returns to the selected destination, not a
      // different page merely because it was nearest at the moment of grabbing.
      start.set(heading.get());
      passed.set(false);
    },
    onUpdate: (e) => {
      'worklet';
      const w = width.get();
      if (w <= 0) return;
      const delta = -(e.translationX - activationX.get()) / w;
      position.set(pagerDragPosition(dragOrigin.get(), delta, count, Motion.rubberBand));
      const target = swipeTarget(start.get(), count, -e.translationX, 0, w, Motion.swipeCommitFraction, Infinity);
      const past = target !== start.get();
      if (past !== passed.get()) {
        passed.set(past);
        if (past) scheduleOnRN(haptic, 'threshold');
      }
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) {
        // Resume the selected destination even when interrupted halfway.
        slideTo(heading.get());
        return;
      }
      const w = width.get();
      const target = swipeTarget(
        start.get(),
        count,
        -e.translationX,
        -e.velocityX,
        w,
        Motion.swipeCommitFraction,
        Motion.swipeCommitVelocity,
      );
      slideTo(target);
      scheduleOnRN(settleOn, target);
    },
  });

  const onLayout = (e: LayoutChangeEvent) => {
    width.set(e.nativeEvent.layout.width);
  };

  const pages = (
    <PagerGestureContext.Provider value={pan}>
      <GestureDetector gesture={pan}>
        <View style={[styles.frame, !renderOverlay && style]} onLayout={onLayout}>
          {renderBackdrop?.(position)}
          {keys.map((key, i) => (
            <PagerPage key={key} index={i} position={position} width={width} isActive={key === active}>
              {renderPage(key, key === settled)}
            </PagerPage>
          ))}
        </View>
      </GestureDetector>
    </PagerGestureContext.Provider>
  );
  if (!renderOverlay) return pages;
  return (
    <View style={[styles.shell, style]}>
      {pages}
      {renderOverlay(position, following)}
    </View>
  );
}

interface PagerPageProps {
  index: number;
  position: SharedValue<number>;
  width: SharedValue<number>;
  isActive: boolean;
  children: React.ReactNode;
}

function PagerPage({ index, position, width, isActive, children }: PagerPageProps) {
  const animated = useAnimatedStyle(() => {
    const w = width.get();
    // Before the first layout the width is 0 and every page would sit on top of the others
    // (the last one, Packs, visibly flashed over the gallery at cold start): show only the
    // page the pager rests on until the width is known.
    const unmeasured = w <= 0 && Math.round(position.get()) !== index;
    return {
      opacity: unmeasured ? 0 : 1,
      transform: [{ translateX: (index - position.get()) * w }],
    };
  });
  const place = useMemo(() => ({ index, position, width }), [index, position, width]);
  return (
    <Animated.View
      style={[styles.page, animated]}
      pointerEvents={isActive ? 'auto' : 'none'}
      importantForAccessibility={isActive ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!isActive}
    >
      <PagerPlaceContext.Provider value={place}>{children}</PagerPlaceContext.Provider>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  frame: { flex: 1, overflow: 'hidden' },
  // Clipped, so what a page holds in place on the screen (usePagerPlace) ends at its edge.
  page: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
});
