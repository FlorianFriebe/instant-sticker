/** Size pill on the crop canvas: shows only while the crop frame is dragged (#315), then fades. */
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay } from 'react-native-reanimated';
import { Text } from '../ui/Text';
import { Lock } from '../../icons';
import { glide } from '../../motion';
import { Colors, FontSize, FontWeight, Motion, Radii, Space } from '../../theme';
import { useTheme } from '../../ThemeContext';
import type { AspectLock } from '../../types';

interface ZoomHudProps {
  aspectLock: AspectLock;
  pixelW: number;
  pixelH: number;
  /** A finger changes the crop (handle, edge or frame): the pill shows. */
  active: boolean;
}

/**
 * Floating top-left badge with the crop size in pixels. Appears while the crop is dragged, stays
 * `Motion.sizePillHoldMs` after release and fades with `glide()`. Format changes do not show it.
 */
export const ZoomHud: React.FC<ZoomHudProps> = ({ aspectLock, pixelW, pixelH, active }) => {
  const { colors } = useTheme();
  const shown = useSharedValue(active ? 1 : 0);
  useEffect(() => {
    shown.set(active ? glide(1) : withDelay(Motion.sizePillHoldMs, glide(0)));
  }, [active, shown]);
  const fade = useAnimatedStyle(() => ({ opacity: shown.get() }));

  const badgeLabel = aspectLock === 'free' ? `${pixelW} × ${pixelH}` : `${aspectLock} · ${pixelW}×${pixelH}`;

  return (
    <View pointerEvents="none" style={styles.topOverlayPillWrap}>
      <Animated.View style={[styles.dimBadge, fade]}>
        {aspectLock !== 'free' && <Lock size={11} color={colors.accentOnMedia} weight="bold" />}
        <Text style={styles.dimBadgeText}>{badgeLabel}</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  topOverlayPillWrap: {
    position: 'absolute',
    top: 8,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dimBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    backgroundColor: Colors.overlayDense,
    paddingVertical: Space.xs,
    paddingHorizontal: Space.md,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dimBadgeText: {
    color: Colors.textPrimary,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
});
