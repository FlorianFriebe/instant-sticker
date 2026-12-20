/**
 * Animated icon transition whenever an icon swaps in place (e.g. Play ↔ Pause, Sun ↔ Moon,
 * Check ↔ Square, Mute ↔ Unmute). Uses a crisp, overshoot-free spin or pop on the UI thread
 * and is fully interruptible on rapid taps.
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { quickGlide } from './glide';

export type IconSwapEffect = 'spin' | 'pop' | 'flip';

interface IconSwapProps {
  /** Changing this key triggers the transition from the previous icon to the new one. */
  iconKey: string | number | boolean;
  /** Transition style: 'spin' (90° turn + scale, default), 'pop' (scale), or 'flip' (horizontal flip). */
  effect?: IconSwapEffect;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export const IconSwap: React.FC<IconSwapProps> = ({
  iconKey,
  effect = 'spin',
  children,
  style,
}) => {
  const reduceMotion = useReducedMotion();
  const [slot, setSlot] = useState<{
    key: string | number | boolean;
    prev: React.ReactNode;
    current: React.ReactNode;
    swapped: boolean;
  }>({ key: iconKey, prev: null, current: children, swapped: false });

  if (iconKey !== slot.key) {
    setSlot({
      key: iconKey,
      prev: reduceMotion ? null : slot.current,
      current: children,
      swapped: !reduceMotion,
    });
  }

  const progress = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion || !slot.swapped) {
      progress.set(1);
      return;
    }
    progress.set(0);
    progress.set(quickGlide(1));
  }, [slot.key, slot.swapped, reduceMotion, progress]);

  const outgoing = slot.prev;

  const inStyle = useAnimatedStyle(() => {
    const p = progress.get();
    if (effect === 'pop') {
      return {
        opacity: p,
        transform: [{ scale: interpolate(p, [0, 1], [0.62, 1]) }],
      };
    }
    if (effect === 'flip') {
      return {
        opacity: p,
        transform: [
          { scaleX: interpolate(p, [0, 1], [0.25, 1]) },
          { scaleY: interpolate(p, [0, 1], [0.85, 1]) },
        ],
      };
    }
    return {
      opacity: p,
      transform: [
        { rotate: `${interpolate(p, [0, 1], [-85, 0])}deg` },
        { scale: interpolate(p, [0, 1], [0.58, 1]) },
      ],
    };
  });

  const outStyle = useAnimatedStyle(() => {
    const p = progress.get();
    if (effect === 'pop') {
      return {
        opacity: 1 - p,
        transform: [{ scale: interpolate(p, [0, 1], [1, 0.62]) }],
      };
    }
    if (effect === 'flip') {
      return {
        opacity: 1 - p,
        transform: [
          { scaleX: interpolate(p, [0, 1], [1, 0.25]) },
          { scaleY: interpolate(p, [0, 1], [1, 0.85]) },
        ],
      };
    }
    return {
      opacity: 1 - p,
      transform: [
        { rotate: `${interpolate(p, [0, 1], [0, 85])}deg` },
        { scale: interpolate(p, [0, 1], [1, 0.58]) },
      ],
    };
  });

  return (
    <View style={[styles.box, style]} pointerEvents="none">
      {outgoing != null && !reduceMotion ? (
        <Animated.View style={[styles.layer, outStyle]} pointerEvents="none">
          {outgoing}
        </Animated.View>
      ) : null}
      <Animated.View style={inStyle} pointerEvents="none">
        {children}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  layer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
