import React, { createContext, useContext, useEffect, useRef } from 'react';
import { type LayoutChangeEvent, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture, type PanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Motion } from '../theme';
import { glide } from './glide';
import { haptic } from './haptics';
import { rubberBand, swipeTarget } from './rubberBand';

/**
 * The pager's swipe, for horizontal scroll rows inside a page: pass it as
 * `block` on a gesture-handler ScrollView so the row scrolls instead of the page.
 */
const PagerGestureContext = createContext<PanGesture | undefined>(undefined);
export const usePagerGesture = () => useContext(PagerGestureContext);

interface TabPagerProps<K extends string> {
  /** Left-to-right order of the pages. */
  keys: readonly K[];
  active: K;
  /** A swipe settled on another page. */
  onSelect: (key: K) => void;
  renderPage: (key: K, isActive: boolean) => React.ReactNode;
  /**
   * Drawn behind all pages and fixed in place, e.g. one header surface that
   * morphs between the pages. `position` is the pager position in pages.
   */
  renderBackdrop?: (position: SharedValue<number>) => React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Main tabs side by side: switching slides the whole visible screen (header
 * included) to the side and the next one follows right behind it. A horizontal
 * swipe anywhere drags the pages along, with resistance past the first and last
 * page; a tap on a tab and a released swipe both end on `glide()`.
 * All pages stay mounted, so each keeps its scroll position.
 */
export function TabPager<K extends string>({ keys, active, onSelect, renderPage, renderBackdrop, style }: TabPagerProps<K>) {
  const activeIndex = Math.max(0, keys.indexOf(active));
  const width = useSharedValue(0);
  /** Current position in pages (0 = first page fully visible). */
  const position = useSharedValue(activeIndex);
  const start = useSharedValue(activeIndex);
  const passed = useSharedValue(false);

  const latest = useRef({ keys, active, onSelect });
  useEffect(() => {
    latest.current = { keys, active, onSelect };
  });

  useEffect(() => {
    position.set(glide(activeIndex));
  }, [activeIndex, position]);

  const settleOn = (index: number) => {
    const { keys: k, active: current, onSelect: select } = latest.current;
    const key = k[index];
    if (key !== undefined && key !== current) select(key);
  };

  const count = keys.length;
  const pan = usePanGesture({
    activeOffsetX: [-Motion.swipeActivate, Motion.swipeActivate],
    failOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    // A second finger (pinch-zoom in the gallery) cancels the swipe: two fingers never move the page.
    maxPointers: 1,
    onActivate: () => {
      'worklet';
      start.set(Math.round(position.get()));
      passed.set(false);
    },
    onUpdate: (e) => {
      'worklet';
      const w = width.get();
      if (w <= 0) return;
      const raw = start.get() - e.translationX / w;
      position.set(rubberBand(raw, 0, count - 1, 1, Motion.rubberBand));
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
        // Cut short (second finger): back to where the swipe started.
        position.set(glide(start.get()));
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
      position.set(glide(target));
      scheduleOnRN(settleOn, target);
    },
  });

  const onLayout = (e: LayoutChangeEvent) => {
    width.set(e.nativeEvent.layout.width);
  };

  return (
    <PagerGestureContext.Provider value={pan}>
      <GestureDetector gesture={pan}>
        <View style={[styles.frame, style]} onLayout={onLayout}>
          {renderBackdrop?.(position)}
          {keys.map((key, i) => (
            <PagerPage key={key} index={i} position={position} width={width} isActive={key === active}>
              {renderPage(key, key === active)}
            </PagerPage>
          ))}
        </View>
      </GestureDetector>
    </PagerGestureContext.Provider>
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
  const animated = useAnimatedStyle(() => ({
    transform: [{ translateX: (index - position.get()) * width.get() }],
  }));
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, animated]}
      pointerEvents={isActive ? 'auto' : 'none'}
      importantForAccessibility={isActive ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!isActive}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, overflow: 'hidden' },
});
