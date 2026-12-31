/** How the editor opens and closes: the picture flies from and to its gallery tile, or the page glides in and out. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { type ViewStyle, useWindowDimensions } from 'react-native';
import {
  type AnimatedStyle,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { afterPaint, glide, quickGlide } from '../../motion';
import { isValidRect, measureRect, relativeRect, type ViewHandle, type WindowRect } from '../../motion/measure';
import { morphAt, morphOpacity } from '../../motion/morphMath';
import { GridLayout, Motion, Space } from '../../theme';
import { heroPictureRect, type HeroPicture } from './heroMath';

/** The canvas normally reports its size within a frame or two; if it never does, the editor shows without the flight. */
const LAYOUT_SAFETY_MS = 400;

interface UseEditorHeroTransitionArgs {
  /** The tapped gallery tile; without one the editor glides in from the right like every other page. */
  origin: WindowRect | null | undefined;
  /** The app's pages show behind the editor; false (cold start with a shared picture) = it is there at once. */
  overApp?: boolean;
  /** Where the picture lies on the canvas now. */
  picture: HeroPicture;
  /** The tool sheet is laid out, so `picture` is final. Before that the picture would fly to the wrong place. */
  ready?: boolean;
  /** Closes the editor; false = it could not be closed and stays. */
  onBack: () => void | boolean | Promise<void | boolean>;
  /** The editor covers the pages completely. */
  onEntered?: () => void;
  /** The way out begins: the pages have to show behind the editor from now on. */
  onLeaving?: () => void;
  /** Closing failed, the editor is back in place. */
  onStayed?: () => void;
}

export interface EditorHeroTransition {
  hasOrigin: boolean;
  leaving: boolean;
  leave: () => void;
  onCanvasLayout: (view: ViewHandle | null, width: number, height: number) => void;
  rootStyle: AnimatedStyle<ViewStyle>;
  groundStyle: AnimatedStyle<ViewStyle>;
  topBarStyle: AnimatedStyle<ViewStyle>;
  chromeStyle: AnimatedStyle<ViewStyle>;
  sideStyle: AnimatedStyle<ViewStyle>;
  clipStyle: AnimatedStyle<ViewStyle>;
  contentStyle: AnimatedStyle<ViewStyle>;
}

/**
 * The editor's way in and out. From the gallery the picture itself flies between its tile and the canvas while the
 * editor's ground and tools fade over the gallery, which stays in place behind it. Opened any other way the whole
 * editor glides in from the right and back out. After a rotation the tile is somewhere else: then it only fades.
 */
export function useEditorHeroTransition({
  origin,
  overApp = true,
  picture,
  ready = true,
  onBack,
  onEntered,
  onLeaving,
  onStayed,
}: UseEditorHeroTransitionArgs): EditorHeroTransition {
  const win = useWindowDimensions();
  const mountWinRef = useRef({ width: win.width, height: win.height });
  const currentWinRef = useRef({ width: win.width, height: win.height });
  const reduceMotion = useReducedMotion();
  const hasOrigin = isValidRect(origin) && !reduceMotion;
  const slidesIn = !hasOrigin && overApp && !reduceMotion;

  const progress = useSharedValue(hasOrigin ? 0 : 1);
  const chrome = useSharedValue(hasOrigin ? 0 : 1);
  const rootOpacity = useSharedValue(reduceMotion ? 0 : 1);
  const from = useSharedValue<WindowRect | null>(null);
  const boxW = useSharedValue(0);
  const boxH = useSharedValue(0);
  /** 0 = in place, 1 = off to the right. */
  const aside = useSharedValue(slidesIn ? 1 : 0);

  const [leaving, setLeaving] = useState(false);
  const leavingRef = useRef(false);
  const mountedRef = useRef(true);
  const measuringRef = useRef(false);
  const measuredRef = useRef(false);
  const readyRef = useRef(ready);
  const begunRef = useRef(false);
  const safetyRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelPaintRef = useRef<(() => void) | null>(null);
  const live = useRef({ onBack, onEntered, onLeaving, onStayed });
  useEffect(() => {
    live.current = { onBack, onEntered, onLeaving, onStayed };
  });

  useEffect(() => {
    currentWinRef.current = { width: win.width, height: win.height };
  }, [win.width, win.height]);

  /** The editor is heavy to mount: it only starts to move once it is drawn, or the first half would be lost. */
  const begin = useCallback(() => {
    if (begunRef.current) return;
    begunRef.current = true;
    if (safetyRef.current) clearTimeout(safetyRef.current);
    const entered = () => live.current.onEntered?.();
    const done = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(entered);
    };
    cancelPaintRef.current = afterPaint(() => {
      if (!mountedRef.current || leavingRef.current) return;
      if (hasOrigin) {
        chrome.set(quickGlide(1));
        progress.set(quickGlide(1, done));
      } else {
        aside.set(glide(0, done));
      }
    });
  }, [aside, chrome, hasOrigin, progress]);

  useEffect(() => {
    mountedRef.current = true;
    if (reduceMotion) {
      rootOpacity.set(withTiming(1, { duration: Motion.fadeMs }));
      live.current.onEntered?.();
    } else if (hasOrigin) {
      safetyRef.current = setTimeout(begin, LAYOUT_SAFETY_MS);
    } else if (slidesIn) {
      begin();
    } else {
      live.current.onEntered?.();
    }
    return () => {
      mountedRef.current = false;
      cancelPaintRef.current?.();
      if (safetyRef.current) clearTimeout(safetyRef.current);
    };
  }, [begin, hasOrigin, reduceMotion, rootOpacity, slidesIn]);

  useEffect(() => {
    readyRef.current = ready;
    if (ready && measuredRef.current) begin();
  }, [begin, ready]);

  const finishBack = useCallback(async () => {
    const closed = await live.current.onBack();
    if (closed !== false || !mountedRef.current) return;
    // Still open: bring everything back instead of leaving an invisible editor over the app.
    leavingRef.current = false;
    setLeaving(false);
    chrome.set(quickGlide(1));
    rootOpacity.set(quickGlide(1));
    aside.set(quickGlide(0));
    progress.set(quickGlide(1));
    live.current.onStayed?.();
  }, [aside, chrome, progress, rootOpacity]);

  const leave = useCallback(() => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setLeaving(true);
    cancelPaintRef.current?.();
    if (safetyRef.current) clearTimeout(safetyRef.current);
    live.current.onLeaving?.();
    if (reduceMotion) {
      void finishBack();
      return;
    }
    const sameWindow =
      Math.abs(currentWinRef.current.width - mountWinRef.current.width) < 1 &&
      Math.abs(currentWinRef.current.height - mountWinRef.current.height) < 1;
    const done = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(finishBack);
    };
    // The pages come back behind the editor first, then it moves.
    cancelPaintRef.current = afterPaint(() => {
      if (!mountedRef.current) return;
      if (!hasOrigin) {
        aside.set(quickGlide(1, done));
      } else if (sameWindow && from.get() !== null) {
        chrome.set(quickGlide(0));
        progress.set(quickGlide(0, done));
      } else {
        rootOpacity.set(quickGlide(0, done));
      }
    });
  }, [aside, chrome, finishBack, from, hasOrigin, progress, reduceMotion, rootOpacity]);

  const onCanvasLayout = useCallback(
    (view: ViewHandle | null, width: number, height: number) => {
      boxW.set(width);
      boxH.set(height);
      if (!hasOrigin || measuringRef.current || leavingRef.current || width <= 0 || height <= 0 || !origin) return;
      measuringRef.current = true;
      measureRect(view, (containerRect) => {
        if (!mountedRef.current || leavingRef.current || begunRef.current) return;
        if (containerRect) from.set(relativeRect(origin, containerRect));
        measuredRef.current = true;
        if (readyRef.current) begin();
      });
    },
    [begin, boxH, boxW, from, hasOrigin, origin]
  );

  const screenWidth = win.width;
  const rootStyle = useAnimatedStyle(() => ({
    opacity: rootOpacity.get(),
    transform: [{ translateX: aside.get() * screenWidth }],
  }));

  const groundStyle = useAnimatedStyle(() => ({ opacity: chrome.get() }));

  const topBarStyle = useAnimatedStyle(() => {
    const c = chrome.get();
    return {
      opacity: c,
      transform: [{ translateY: -Space.md * (1 - c) }],
    };
  });

  const chromeStyle = useAnimatedStyle(() => {
    const c = chrome.get();
    return {
      opacity: c,
      transform: [{ translateY: Motion.contentShift * (1 - c) }],
    };
  });

  const sideStyle = useAnimatedStyle(() => {
    const c = chrome.get();
    return {
      opacity: c,
      transform: [{ translateY: Motion.contentShift * (1 - c) }],
    };
  });

  const clipStyle = useAnimatedStyle((): ViewStyle => {
    const p = progress.get();
    const r = from.get();
    const w = boxW.get();
    const h = boxH.get();
    if (!r || w <= 0 || h <= 0 || p >= 1) {
      return {
        left: 0,
        top: 0,
        width: w > 0 ? w : '100%',
        height: h > 0 ? h : '100%',
        borderRadius: 0,
        opacity: p,
      };
    }
    return {
      ...morphAt(p, r, w, h, heroPictureRect(w, h, picture)).clip,
      borderRadius: GridLayout.radius * (1 - p),
      opacity: morphOpacity(p),
    };
  });

  const contentStyle = useAnimatedStyle((): ViewStyle => {
    const p = progress.get();
    const r = from.get();
    const w = boxW.get();
    const h = boxH.get();
    // Always a fixed size, never `flex`: a key given once stays, and the canvas would shrink along with the clip.
    const width = w > 0 ? w : '100%';
    const height = h > 0 ? h : '100%';
    if (!r || p >= 1 || w <= 0 || h <= 0) {
      return { width, height, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] };
    }
    const { translateX, translateY, scale } = morphAt(p, r, w, h, heroPictureRect(w, h, picture));
    return { width, height, transform: [{ translateX }, { translateY }, { scale }] };
  });

  return {
    hasOrigin,
    leaving,
    leave,
    onCanvasLayout,
    rootStyle,
    groundStyle,
    topBarStyle,
    chromeStyle,
    sideStyle,
    clipStyle,
    contentStyle,
  };
}
