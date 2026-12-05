import React, { useSyncExternalStore } from 'react';
import { Image, StyleSheet } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import type { ViewStyle } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Radii, Space } from '../../theme';
import type { GalleryMediaItem } from '../../types';
import { tileSizeFor, TILE_GAP, type ZoomPlan } from './galleryLayout';
import type { SlotStore } from './zoomSlots';

interface GalleryZoomOverlayProps {
  plan: ZoomPlan | null;
  items: GalleryMediaItem[];
  /** Fades and scales with the pinch (from useGalleryColumns). */
  style: AnimatedStyle<ViewStyle>;
}

/** A grid the pinch passes through, drawn over the list while the fingers move. */
const GalleryZoomOverlay: React.FC<GalleryZoomOverlayProps> = React.memo(({ plan, items, style }) => {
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
              // Decode at tile size: full photos made the pinch stutter and the tiles stay grey.
              resizeMethod="resize"
              style={[
                styles.tile,
                {
                  left: Space.lg + (i % plan.to) * pitch,
                  top: plan.top + Math.floor(i / plan.to) * pitch,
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
});
GalleryZoomOverlay.displayName = 'GalleryZoomOverlay';

interface GalleryZoomSlotsProps {
  slots: SlotStore;
  items: GalleryMediaItem[];
  styles: readonly [AnimatedStyle<ViewStyle>, AnimatedStyle<ViewStyle>];
}

/** Both overlay slots; only they re-render when the pinch passes a step. */
export const GalleryZoomSlots: React.FC<GalleryZoomSlotsProps> = ({ slots, items, styles: slotStyles }) => {
  const [even, odd] = useSyncExternalStore(slots.subscribe, slots.get);
  return (
    <>
      <GalleryZoomOverlay plan={even} items={items} style={slotStyles[0]} />
      <GalleryZoomOverlay plan={odd} items={items} style={slotStyles[1]} />
    </>
  );
};

const styles = StyleSheet.create({
  tile: { position: 'absolute', borderRadius: Radii.lg },
});
