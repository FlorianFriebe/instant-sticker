import { useCallback, useEffect, useRef } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { glide } from './glide';

/** Layout changes (dp) smaller than this don't move the indicator. */
const RELAYOUT_PX = 6;

export interface ItemLayout {
  x: number;
  width: number;
}

/** Interpolates the pill edges in page units, without changing its layout. */
export function pagerIndicatorEdges(position: number, items: readonly ItemLayout[]) {
  'worklet';
  if (!items.length || !Number.isFinite(position)) return null;
  const page = Math.max(0, Math.min(items.length - 1, position));
  const index = Math.floor(page);
  const a = items[index];
  const b = items[Math.min(items.length - 1, index + 1)];
  if (!a || !b || a.width <= 0 || b.width <= 0) return null;
  const t = page - index;
  const left = a.x + (b.x - a.x) * t;
  const right = a.x + a.width + (b.x + b.width - a.x - a.width) * t;
  return { left, right };
}

export interface SlidingIndicator {
  /** Pass to each item: `onLayout={indicator.onItemLayout(key)}`. */
  onItemLayout: (key: string) => (e: LayoutChangeEvent) => void;
  /** Absolute-positioned indicator style (translateX + width). */
  style: ReturnType<typeof useAnimatedStyle>;
  /** Left/right edge in the container, for gestures that drive the indicator. */
  left: SharedValue<number>;
  right: SharedValue<number>;
  /** 0 until the first item was measured, then 1. */
  visible: SharedValue<number>;
  /** Measured item layouts in `keys` order (UI-thread copy for gestures). */
  items: SharedValue<ItemLayout[]>;
  /** Spring the indicator to the item `key` (e.g. after a drag was released). */
  settle: (key: string) => void;
}

/**
 * One indicator (pill, thumb or underline) that glides between items instead of
 * jumping. Both edges use the same base curve (`glide()`),
 * so a tap and a released swipe end exactly the same way.
 */
export function useSlidingIndicator(keys: readonly string[], activeKey: string): SlidingIndicator {
  const layouts = useRef(new Map<string, ItemLayout>());
  const activeRef = useRef(activeKey);
  const left = useSharedValue(0);
  const right = useSharedValue(0);
  const visible = useSharedValue(0);
  const items = useSharedValue<ItemLayout[]>([]);
  const keysRef = useRef(keys);
  useEffect(() => {
    keysRef.current = keys;
  }, [keys]);

  const settle = useCallback(
    (key: string) => {
      const target = layouts.current.get(key);
      if (!target) return;
      const toLeft = target.x;
      const toRight = target.x + target.width;
      if (visible.get() === 0) {
        // First placement: no animation from 0.
        left.set(toLeft);
        right.set(toRight);
        visible.set(1);
        return;
      }
      left.set(glide(toLeft));
      right.set(glide(toRight));
    },
    [left, right, visible],
  );

  useEffect(() => {
    activeRef.current = activeKey;
    settle(activeKey);
  }, [activeKey, settle]);

  const onItemLayout = useCallback(
    (key: string) => (e: LayoutChangeEvent) => {
      const { x, width } = e.nativeEvent.layout;
      const before = layouts.current.get(key);
      layouts.current.set(key, { x, width });
      items.set(keysRef.current.map((k) => layouts.current.get(k) ?? { x: 0, width: 0 }));
      // Small changes come from the label turning bold/regular while the tab changes; this
      // event can arrive before activeRef is updated, so jumping then would snap the
      // indicator back to the old tab.
      const moved = !before || Math.abs(before.x - x) > RELAYOUT_PX || Math.abs(before.width - width) > RELAYOUT_PX;
      if (key === activeRef.current && moved) {
        // Re-measure (rotation, font scale): jump without animation.
        left.set(x);
        right.set(x + width);
        visible.set(1);
      }
    },
    [left, right, visible, items],
  );

  const style = useAnimatedStyle(() => ({
    opacity: visible.get(),
    width: Math.max(0, right.get() - left.get()),
    transform: [{ translateX: left.get() }],
  }));

  return { onItemLayout, style, left, right, visible, items, settle };
}
