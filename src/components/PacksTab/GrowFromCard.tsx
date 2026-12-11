import React, { useEffect, useRef, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, { interpolate, interpolateColor, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { measureRect, quickGlide, type ViewHandle, type WindowRect } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Radii } from '../../theme';

interface GrowFromCardProps {
  /** The tapped pack card on screen; null shows the content at once (widget, back from the editor). */
  origin: WindowRect | null;
  /** Closing: the page shrinks back into its card, then `onGone`. */
  leaving?: boolean;
  onGone?: () => void;
  children: React.ReactNode;
}

/**
 * U2 for opening a pack: a card-coloured surface grows from the card to the full
 * page while the pack fades in on it. The content keeps its full size and is
 * only clipped, so nothing in it is squashed. Closing runs the same way back.
 */
export function GrowFromCard({ origin, leaving = false, onGone, children }: GrowFromCardProps) {
  const { colors } = useTheme();
  const box = useRef<ViewHandle>(null);
  const started = useRef(false);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const boxW = useSharedValue(0);
  const boxH = useSharedValue(0);
  const progress = useSharedValue(origin ? 0 : 1);
  // The card relative to this page (the page itself sits inside the tab pager).
  const from = useSharedValue<WindowRect | null>(null);

  useEffect(() => {
    if (!leaving) return;
    // Back into the card it came from; without a card there is nothing to shrink to.
    if (!origin || from.get() == null) {
      onGone?.();
      return;
    }
    const done = () => onGone?.();
    progress.set(
      quickGlide(0, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(done);
      })
    );
  }, [leaving, origin, from, progress, onGone]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    boxW.set(w);
    boxH.set(h);
    setSize((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    if (!origin || started.current) return;
    started.current = true;
    measureRect(box.current, (page) => {
      if (!page) {
        progress.set(1);
        return;
      }
      from.set({ x: origin.x - page.x, y: origin.y - page.y, width: origin.width, height: origin.height });
      progress.set(quickGlide(1));
    });
  };

  const clipStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const r = from.get();
    const w = boxW.get();
    const h = boxH.get();
    if (w <= 0 || h <= 0 || p >= 1 || !r) return { left: 0, top: 0, width: w, height: h, borderRadius: 0 };
    return {
      left: r.x * (1 - p),
      top: r.y * (1 - p),
      width: r.width + (w - r.width) * p,
      height: r.height + (h - r.height) * p,
      borderRadius: Radii.card * (1 - p),
      backgroundColor: interpolateColor(p, [0, 0.5], [colors.card, colors.bg]),
    };
  });
  const contentStyle = useAnimatedStyle(() => ({
    width: boxW.get(),
    height: boxH.get(),
    opacity:
      progress.get() >= 1 ? 1 : from.get() == null ? 0 : interpolate(progress.get(), [0, 0.3], [0, 1], 'clamp'),
  }));

  if (!origin) return <>{children}</>;
  return (
    <View ref={box} style={styles.fill} onLayout={onLayout} collapsable={false}>
      {size && (
        <Animated.View style={[styles.clip, clipStyle]}>
          <Animated.View style={contentStyle}>{children}</Animated.View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  clip: { position: 'absolute', overflow: 'hidden' },
});
