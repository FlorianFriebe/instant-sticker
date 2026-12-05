import React from 'react';
import { Image, StyleSheet } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import type { ViewStyle } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Radii, Space } from '../../theme';
import type { GalleryMediaItem } from '../../types';
import { tileSizeFor, TILE_GAP, type ZoomPlan } from './galleryLayout';

interface GalleryZoomOverlayProps {
  plan: ZoomPlan | null;
  items: GalleryMediaItem[];
  /** Fades in and scales with the pinch (from useGalleryColumns). */
  style: AnimatedStyle<ViewStyle>;
}

/** The grid a pinch is heading for, drawn over the list while the fingers move. */
export const GalleryZoomOverlay: React.FC<GalleryZoomOverlayProps> = ({ plan, items, style }) => {
  const { colors } = useTheme();
  const size = plan ? tileSizeFor(plan.to) : 0;
  const pitch = size + TILE_GAP;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      {plan
        ? items.slice(plan.startIndex, plan.startIndex + plan.count).map((item, i) => (
            <Image
              key={item.id}
              source={{ uri: item.uri }}
              resizeMode="cover"
              style={[
                styles.tile,
                {
                  left: Space.lg + (i % plan.to) * pitch,
                  top: plan.anchorY + Math.floor(i / plan.to) * pitch,
                  width: size,
                  height: size,
                  backgroundColor: colors.thumb,
                },
              ]}
            />
          ))
        : null}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  tile: { position: 'absolute', borderRadius: Radii.lg },
});
