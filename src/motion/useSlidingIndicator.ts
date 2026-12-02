import { useCallback, useEffect, useRef } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { Motion } from '../theme';

export interface ItemLayout {
  x: number;
  width: number;
}

export interface SlidingIndicator {
  /** Pass to each item: `onLayout={indicator.onItemLayout(key)}`. */
  onItemLayout: (key: string) => (e: LayoutChangeEvent) => void;
  /** Absolute-positioned indicator style (translateX + width). */
  style: ReturnType<typeof useAnimatedStyle>;
  /** Left/right edge in the container, for gestures that drive the indicator. */
  left: SharedValue<number>;
  right: SharedValue<number>;
  /** Measured item layouts in `keys` order (UI-thread copy for gestures). */
  items: SharedValue<ItemLayout[]>;
  /** Spring the indicator to the item `key` (e.g. after a drag was released). */
  settle: (key: string) => void;
}

/**
 * One indicator (pill, thumb or underline) that glides between items instead of
 * jumping. The leading edge moves with a snappy spring and the trailing edge
 * follows a little slower, so the indicator stretches briefly in the direction
 * of travel, then settles.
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
      const movingRight = toLeft > left.get();
      left.set(withSpring(toLeft, movingRight ? Motion.trail : Motion.snappy));
      right.set(withSpring(toRight, movingRight ? Motion.snappy : Motion.trail));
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
      layouts.current.set(key, { x, width });
      items.set(keysRef.current.map((k) => layouts.current.get(k) ?? { x: 0, width: 0 }));
      if (key === activeRef.current) {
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

  return { onItemLayout, style, left, right, items, settle };
}
