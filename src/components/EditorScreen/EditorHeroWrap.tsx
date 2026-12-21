/** Gallery-to-editor hero transition hook and canvas/chrome animated wrappers. */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  type LayoutChangeEvent,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  type AnimatedStyle,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { quickGlide } from '../../motion';
import { isValidRect, measureRect, relativeRect, type ViewHandle, type WindowRect } from '../../motion/measure';
import { GridLayout, Motion, Space } from '../../theme';

/** Safety fallback past `measureRect`'s 120ms timeout so the canvas is never stuck hidden. */
const MEASURE_SAFETY_MS = 140;

interface UseEditorHeroTransitionArgs {
  origin: WindowRect | null | undefined;
  onBack: () => void;
}

export interface EditorHeroTransition {
  hasOrigin: boolean;
  leaving: boolean;
  leave: () => void;
  onCanvasLayout: (view: ViewHandle | null, width: number, height: number) => void;
  rootStyle: AnimatedStyle<ViewStyle>;
  topBarStyle: AnimatedStyle<ViewStyle>;
  chromeStyle: AnimatedStyle<ViewStyle>;
  sideStyle: AnimatedStyle<ViewStyle>;
  clipStyle: AnimatedStyle<ViewStyle>;
  contentStyle: AnimatedStyle<ViewStyle>;
}

/** Coordinates parallel hero canvas expansion, chrome entrance, and rotation-safe discard exit. */
export function useEditorHeroTransition({ origin, onBack }: UseEditorHeroTransitionArgs): EditorHeroTransition {
  const win = useWindowDimensions();
  const mountWinRef = useRef({ width: win.width, height: win.height });
  const currentWinRef = useRef({ width: win.width, height: win.height });
  const reduceMotion = useReducedMotion();
  const hasOrigin = isValidRect(origin) && !reduceMotion;

  const progress = useSharedValue(hasOrigin ? 0 : 1);
  const chrome = useSharedValue(hasOrigin ? 0 : 1);
  const rootOpacity = useSharedValue(reduceMotion ? 0 : 1);
  const from = useSharedValue<WindowRect | null>(null);
  const boxW = useSharedValue(0);
  const boxH = useSharedValue(0);

  const [leaving, setLeaving] = useState(false);
  const leavingRef = useRef(false);
  const finishedRef = useRef(false);
  const mountedRef = useRef(true);
  const startedRef = useRef(false);
  const safetyRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    currentWinRef.current = { width: win.width, height: win.height };
  }, [win.width, win.height]);

  useEffect(() => {
    mountedRef.current = true;
    if (reduceMotion) {
      rootOpacity.set(withTiming(1, { duration: Motion.fadeMs }));
    } else if (hasOrigin) {
      chrome.set(quickGlide(1));
      safetyRef.current = setTimeout(() => {
        if (mountedRef.current && !leavingRef.current && from.get() === null && progress.get() === 0) {
          progress.set(quickGlide(1));
        }
      }, MEASURE_SAFETY_MS);
    }
    return () => {
      mountedRef.current = false;
      if (safetyRef.current) {
        clearTimeout(safetyRef.current);
        safetyRef.current = null;
      }
    };
  }, [chrome, from, hasOrigin, progress, reduceMotion, rootOpacity]);

  const finishBack = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onBack();
  }, [onBack]);

  const leave = useCallback(() => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setLeaving(true);
    if (safetyRef.current) {
      clearTimeout(safetyRef.current);
      safetyRef.current = null;
    }
    if (!isValidRect(origin) || reduceMotion) {
      finishBack();
      return;
    }
    const sameWindow =
      Math.abs(currentWinRef.current.width - mountWinRef.current.width) < 1 &&
      Math.abs(currentWinRef.current.height - mountWinRef.current.height) < 1;
    chrome.set(quickGlide(0));
    if (sameWindow && from.get() !== null) {
      progress.set(
        quickGlide(0, (finished) => {
          'worklet';
          if (finished) scheduleOnRN(finishBack);
        })
      );
      return;
    }
    rootOpacity.set(
      quickGlide(0, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(finishBack);
      })
    );
  }, [chrome, finishBack, from, origin, progress, reduceMotion, rootOpacity]);

  const onCanvasLayout = useCallback(
    (view: ViewHandle | null, width: number, height: number) => {
      boxW.set(width);
      boxH.set(height);
      if (!hasOrigin || startedRef.current || leavingRef.current || width <= 0 || height <= 0 || !origin) return;
      startedRef.current = true;
      measureRect(view, (containerRect) => {
        if (!mountedRef.current || leavingRef.current) return;
        if (safetyRef.current) {
          clearTimeout(safetyRef.current);
          safetyRef.current = null;
        }
        if (!containerRect) {
          progress.set(quickGlide(1));
          return;
        }
        from.set(relativeRect(origin, containerRect));
        progress.set(quickGlide(1));
      });
    },
    [boxH, boxW, from, hasOrigin, origin, progress]
  );

  const rootStyle = useAnimatedStyle(() => ({
    opacity: rootOpacity.get(),
  }));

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
      };
    }
    return {
      left: r.x * (1 - p),
      top: r.y * (1 - p),
      width: r.width + (w - r.width) * p,
      height: r.height + (h - r.height) * p,
      borderRadius: GridLayout.radius * (1 - p),
    };
  });

  const contentStyle = useAnimatedStyle((): ViewStyle => {
    const p = progress.get();
    const r = from.get();
    const w = boxW.get();
    const h = boxH.get();
    if (w <= 0 || h <= 0) {
      return { flex: 1, opacity: p >= 1 ? 1 : 0 };
    }
    if (!r) {
      return { width: w, height: h, opacity: p };
    }
    if (p >= 1) {
      return {
        width: w,
        height: h,
        opacity: 1,
        transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }],
      };
    }
    const minScale = Math.max(0.15, Math.min(1, Math.max(r.width / w, r.height / h)));
    const scale = minScale + (1 - minScale) * p;
    const opacity = p >= 0.25 ? 1 : 0.25 + (0.75 * p) / 0.25;
    return {
      width: w,
      height: h,
      opacity,
      transform: [
        { translateX: ((r.width - w) / 2) * (1 - p) },
        { translateY: ((r.height - h) / 2) * (1 - p) },
        { scale },
      ],
    };
  });

  return {
    hasOrigin,
    leaving,
    leave,
    onCanvasLayout,
    rootStyle,
    topBarStyle,
    chromeStyle,
    sideStyle,
    clipStyle,
    contentStyle,
  };
}

interface EditorHeroCanvasProps {
  hero: EditorHeroTransition;
  contentPadding?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** Clipped hero container around `EditorCanvas` keeping inner media un-squashed during flight. */
export function EditorHeroCanvas({ hero, contentPadding, children }: EditorHeroCanvasProps) {
  const boxRef = useRef<ViewHandle>(null);

  if (!hero.hasOrigin) {
    return (
      <View testID="editor-hero-canvas" style={[styles.fill, contentPadding]}>
        {children}
      </View>
    );
  }

  return (
    <View
      ref={boxRef}
      testID="editor-hero-canvas"
      style={styles.fill}
      onLayout={(e: LayoutChangeEvent) => {
        const { width, height } = e.nativeEvent.layout;
        hero.onCanvasLayout(boxRef.current, width, height);
      }}
      collapsable={false}
    >
      <Animated.View style={[styles.clip, hero.clipStyle]}>
        <Animated.View style={[hero.contentStyle, contentPadding]}>{children}</Animated.View>
      </Animated.View>
    </View>
  );
}

interface EditorHeroRootProps {
  hero: EditorHeroTransition;
  backgroundColor: string;
  children: React.ReactNode;
}

/** Root container that locks touches while the hero exit runs and fades out on rotation fallback. */
export function EditorHeroRoot({ hero, backgroundColor, children }: EditorHeroRootProps) {
  return (
    <Animated.View
      testID="editor-root"
      pointerEvents={hero.leaving ? 'none' : 'auto'}
      style={[styles.fill, { backgroundColor }, hero.rootStyle]}
    >
      {children}
    </Animated.View>
  );
}

interface EditorHeroSideWrapProps {
  hero: EditorHeroTransition;
  collapsed: boolean;
  children: React.ReactNode;
}

/** Side-panel wrapper keeping absolute positioning intact when collapsed on tablet landscape. */
export function EditorHeroSideWrap({ hero, collapsed, children }: EditorHeroSideWrapProps) {
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[collapsed ? styles.sideCollapsedWrap : styles.sideWrap, hero.sideStyle]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  clip: { position: 'absolute', overflow: 'hidden' },
  sideWrap: { flexDirection: 'row', zIndex: 2 },
  sideCollapsedWrap: { ...StyleSheet.absoluteFill, zIndex: 2 },
});
