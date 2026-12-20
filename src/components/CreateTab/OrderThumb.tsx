/** One numbered photo in the animation order strip: long press lifts it, drag sideways moves it, × removes it. */
import React, { useRef } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { X } from '../../icons';
import { haptic, PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { Text } from '../ui/Text';
import { dropIndex, moveActions } from './animationOrder';

/** Side of a thumbnail and the distance between two slots in the strip. */
export const ORDER_THUMB = 72;
export const ORDER_PITCH = ORDER_THUMB + Space.sm;
const BADGE = 22;
const REMOVE = 24;
const LIFT_SCALE = 1.08;
const REMOVE_ICON = 14;

interface OrderThumbProps {
  uri: string;
  /** Position in the strip, 0-based. */
  index: number;
  count: number;
  /** Photo is dropped `to` slots away from its place (index in the new order). */
  onDrop: (to: number) => void;
  onLift: () => void;
  onRelease: () => void;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
}

export const OrderThumb: React.FC<OrderThumbProps> = ({ uri, index, count, onDrop, onLift, onRelease, onMove, onRemove }) => {
  const { colors } = useTheme();
  const dx = useSharedValue(0);
  const lifted = useSharedValue(0);
  const active = useRef(false);
  const lastDx = useRef(0);
  const can = moveActions(index, count);

  const pan = usePanGesture({
    runOnJS: true,
    activateAfterLongPress: Motion.dragSelectHoldMs,
    maxPointers: 1,
    onActivate: () => {
      active.current = true;
      lastDx.current = 0;
      lifted.set(1);
      haptic('dragStart');
      onLift();
    },
    onUpdate: (e) => {
      if (!active.current) return;
      lastDx.current = e.translationX;
      dx.set(e.translationX);
    },
    onFinalize: () => {
      if (!active.current) return;
      active.current = false;
      const to = dropIndex(index, lastDx.current, ORDER_PITCH, count);
      // The slot has moved under the finger: start from where the thumbnail was dropped and settle in.
      dx.set(lastDx.current - (to - index) * ORDER_PITCH);
      dx.set(withSpring(0, Motion.snap));
      lifted.set(withSpring(0, Motion.snap));
      if (to !== index) {
        haptic('snap');
        onDrop(to);
      }
      onRelease();
    },
  });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: dx.get() }, { scale: 1 + (LIFT_SCALE - 1) * lifted.get() }],
    zIndex: lifted.get() > 0 ? 1 : 0,
  }));

  return (
    <Animated.View style={[styles.slot, style]}>
      <GestureDetector gesture={pan}>
        <View
          accessible
          accessibilityLabel={`Foto ${index + 1} von ${count}`}
          accessibilityHint="Lange drücken und ziehen verschiebt das Foto"
          accessibilityActions={[
            ...(can.front ? [{ name: 'front', label: 'Nach vorne' }] : []),
            ...(can.back ? [{ name: 'back', label: 'Nach hinten' }] : []),
          ]}
          onAccessibilityAction={(e) => {
            if (e.nativeEvent.actionName === 'front') onMove(-1);
            else if (e.nativeEvent.actionName === 'back') onMove(1);
          }}
          style={[styles.thumb, { backgroundColor: colors.thumb }]}
        >
          <Image source={{ uri }} style={styles.image} resizeMode="cover" resizeMethod="resize" />
        </View>
      </GestureDetector>
      <View pointerEvents="none" style={[styles.badge, { backgroundColor: colors.accent }]}>
        <Text style={[styles.badgeText, { color: colors.accentOn }]}>{index + 1}</Text>
      </View>
      <PressableScale
        onPress={onRemove}
        hitSlop={Space.xs}
        accessibilityRole="button"
        accessibilityLabel={`Foto ${index + 1} entfernen`}
        style={[styles.remove, { backgroundColor: colors.glass }]}
      >
        <X size={REMOVE_ICON} color={colors.textPrimary} weight="bold" />
      </PressableScale>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  slot: { width: ORDER_THUMB, height: ORDER_THUMB },
  thumb: { width: ORDER_THUMB, height: ORDER_THUMB, borderRadius: Radii.md, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute',
    top: Space.xs,
    left: Space.xs,
    minWidth: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    paddingHorizontal: Space.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
  remove: {
    position: 'absolute',
    top: Space.xs,
    right: Space.xs,
    width: REMOVE,
    height: REMOVE,
    borderRadius: REMOVE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
