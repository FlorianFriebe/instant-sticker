import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { Lock, MagnifyingGlassPlus } from '../../icons';
import { Colors, FontSize, FontWeight, Radii, Space } from '../../theme';
import type { AspectLock } from '../../types';

interface ZoomHudProps {
  aspectLock: AspectLock;
  pixelW: number;
  pixelH: number;
  zoom: number;
  onZoomToCrop: () => void;
  onResetZoom: () => void;
}

/** Floating top bar: crop size badge + "Ran" zoom-to-crop and 1× reset. */
export const ZoomHud: React.FC<ZoomHudProps> = ({
  aspectLock,
  pixelW,
  pixelH,
  zoom,
  onZoomToCrop,
  onResetZoom,
}) => {
  const badgeLabel =
    aspectLock === 'free'
      ? `${pixelW} × ${pixelH}`
      : `${aspectLock} · ${pixelW}×${pixelH}`;
  const isZoomed = zoom > 1.05;

  return (
    <View pointerEvents="box-none" style={styles.topOverlayPillWrap}>
      <View pointerEvents="none" style={styles.dimBadge}>
        {aspectLock !== 'free' && (
          <Lock size={11} color={Colors.accent} weight="bold" />
        )}
        <Text style={styles.dimBadgeText}>{badgeLabel}</Text>
      </View>

      <View style={styles.zoomBtnsRow}>
        <Pressable
          onPress={onZoomToCrop}
          accessibilityRole="button"
          accessibilityLabel={isZoomed ? `Ran, Zoom ${zoom.toFixed(1)}-fach` : 'Ran: auf Ausschnitt zoomen'}
          style={styles.zoomActionBtn}
        >
          <MagnifyingGlassPlus size={13} color={Colors.accent} weight="bold" />
          <Text style={styles.zoomActionText}>
            Ran{isZoomed ? ` ${zoom.toFixed(1)}×` : ''}
          </Text>
        </Pressable>
        {isZoomed && (
          <Pressable
            onPress={onResetZoom}
            accessibilityRole="button"
            accessibilityLabel="Zoom zurücksetzen"
            style={styles.zoomResetBtn}
          >
            <Text style={styles.zoomResetText}>1×</Text>
          </Pressable>
        )}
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
  zoomBtnsRow: {
    flexDirection: 'row',
    gap: Space.sm,
    alignItems: 'center',
  },
  zoomActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    backgroundColor: Colors.overlayOpaque,
    paddingVertical: Space.xs,
    paddingHorizontal: Space.md,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  zoomActionText: {
    color: Colors.accent,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  zoomResetBtn: {
    backgroundColor: Colors.accentSurface,
    paddingVertical: Space.xs,
    paddingHorizontal: Space.sm,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  zoomResetText: {
    color: Colors.textPrimary,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
});
