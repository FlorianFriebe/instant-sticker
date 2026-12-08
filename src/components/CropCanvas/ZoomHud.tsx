import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { Lock } from '../../icons';
import { Colors, FontSize, FontWeight, Radii, Space } from '../../theme';
import type { AspectLock } from '../../types';

interface ZoomHudProps {
  aspectLock: AspectLock;
  pixelW: number;
  pixelH: number;
}

/** Floating top-left badge with the crop size in pixels (zoom has no buttons: pinch, double tap resets). */
export const ZoomHud: React.FC<ZoomHudProps> = ({
  aspectLock,
  pixelW,
  pixelH,
}) => {
  const badgeLabel =
    aspectLock === 'free'
      ? `${pixelW} × ${pixelH}`
      : `${aspectLock} · ${pixelW}×${pixelH}`;

  return (
    <View pointerEvents="box-none" style={styles.topOverlayPillWrap}>
      <View pointerEvents="none" style={styles.dimBadge}>
        {aspectLock !== 'free' && (
          <Lock size={11} color={Colors.accent} weight="bold" />
        )}
        <Text style={styles.dimBadgeText}>{badgeLabel}</Text>
      </View>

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
