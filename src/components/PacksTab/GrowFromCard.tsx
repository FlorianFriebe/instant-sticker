/** Opens a pack out of its card and closes it back into the card (U2). */
import React, { useEffect, useRef } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { afterPaint, measureRect, quickGlide, type ViewHandle, type WindowRect } from '../../motion';
import { relativeRect } from '../../motion/measure';
import { isOnPage, morphAt, morphOpacity, pageTop } from '../../motion/morphMath';
import { useTheme } from '../../ThemeContext';
import { Radii } from '../../theme';

interface GrowFromCardProps {
  /** The tapped pack card on screen; null shows the content at once (widget, back from the editor). */
  origin: WindowRect | null;
  /** The pack's card as it lies in the list now: closing goes there, also after scrolling or turning the phone. */
  card: () => ViewHandle | null;
  /** Closing: the page shrinks back into its card, then `onGone`. */
  leaving?: boolean;
  onGone?: () => void;
  children: React.ReactNode;
}

/**
 * The whole page, scaled down to the card's width, grows from the card to full size. On the first bit of the way it
 * fades in over the real card, on the way back it fades out over it, so neither is ever empty or cut off.
 * Without a card on screen (scrolled away, deleted) closing glides out to the right like every other page.
 */
export function GrowFromCard({ origin, card, leaving = false, onGone, children }: GrowFromCardProps) {
  const { colors } = useTheme();
  const box = useRef<ViewHandle>(null);
  const started = useRef(false);
  const boxW = useSharedValue(0);
  const boxH = useSharedValue(0);
  const progress = useSharedValue(origin ? 0 : 1);
  /** 0 = in place, 1 = gone to the right. */
  const aside = useSharedValue(0);
  // The card relative to this page (the page itself sits inside the tab pager).
  const from = useSharedValue<WindowRect | null>(null);
  const cancelStart = useRef<(() => void) | null>(null);
  const live = useRef({ card, onGone });
  useEffect(() => {
    live.current = { card, onGone };
  });

  const wasLeaving = useRef(false);
  useEffect(() => {
    if (!leaving) {
      // Opened again while it was still closing: back from where it is.
      if (wasLeaving.current) {
        progress.set(quickGlide(1));
        aside.set(quickGlide(0));
      }
      wasLeaving.current = false;
      return;
    }
    wasLeaving.current = true;
    started.current = true;
    cancelStart.current?.();
    let current = true;
    const done = () => {
      if (current) live.current.onGone?.();
    };
    const finished = (ok?: boolean) => {
      'worklet';
      if (ok) scheduleOnRN(done);
    };
    measureRect(live.current.card(), (target) => {
      measureRect(box.current, (page) => {
        if (!current) return;
        const place = target && page ? relativeRect(target, page) : null;
        if (place && page && isOnPage(place, page.width, page.height)) {
          from.set(place);
          progress.set(quickGlide(0, finished));
        } else {
          aside.set(quickGlide(1, finished));
        }
      });
    });
    return () => {
      current = false;
    };
  }, [leaving, from, progress, aside]);

  useEffect(() => () => cancelStart.current?.(), []);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    boxW.set(w);
    boxH.set(h);
    if (!origin || started.current) return;
    started.current = true;
    measureRect(box.current, (page) => {
      if (page) from.set(relativeRect(origin, page));
      // The pack with all its stickers was only just mounted: move once it is drawn.
      cancelStart.current = afterPaint(() => progress.set(page ? quickGlide(1) : 1));
    });
  };

  const clipStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const r = from.get();
    const w = boxW.get();
    const h = boxH.get();
    const transform = [{ translateX: aside.get() * w }];
    if (p >= 1 || !r || w <= 0 || h <= 0) {
      return {
        left: 0, top: 0, width: w > 0 ? w : '100%', height: h > 0 ? h : '100%',
        borderRadius: 0, opacity: p >= 1 ? 1 : 0, backgroundColor: colors.bg, transform,
      };
    }
    return {
      ...morphAt(p, r, w, h, pageTop(r, w)).clip,
      borderRadius: Radii.card * (1 - p),
      opacity: morphOpacity(p),
      backgroundColor: colors.bg,
      transform,
    };
  });
  const contentStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const r = from.get();
    const w = boxW.get();
    const h = boxH.get();
    const size = { width: w > 0 ? w : ('100%' as const), height: h > 0 ? h : ('100%' as const) };
    if (p >= 1 || !r || w <= 0 || h <= 0) {
      return { ...size, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] };
    }
    const { translateX, translateY, scale } = morphAt(p, r, w, h, pageTop(r, w));
    return { ...size, transform: [{ translateX }, { translateY }, { scale }] };
  });

  return (
    <View ref={box} style={styles.fill} onLayout={onLayout} collapsable={false}>
      <Animated.View style={[styles.clip, clipStyle]}>
        <Animated.View style={contentStyle}>{children}</Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  clip: { position: 'absolute', overflow: 'hidden' },
});
