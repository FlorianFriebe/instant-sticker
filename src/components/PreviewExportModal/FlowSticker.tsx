/** The sticker of the save flow: one element that glides from its small place to its large one. */
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { glide } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Confetti } from '../ui';
import type { SaveFlowLayout } from './saveFlowLayout';
import { StickerStage } from './StickerStage';

interface FlowStickerProps {
  layout: SaveFlowLayout;
  /** From "Wird erstellt …" on. */
  large: boolean;
  frames: string[];
  activeFrameIdx: number;
  loading: boolean;
  isAnimated: boolean;
  /** Raised for the first and the last sticker of a pack. */
  confetti: number;
}

export function FlowSticker({ layout, large, confetti, ...stage }: FlowStickerProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const grown = useSharedValue(large ? 1 : 0);
  useEffect(() => {
    grown.set(reduceMotion ? Number(large) : glide(large ? 1 : 0));
  }, [large, grown, reduceMotion]);

  // Drawn at its large size and scaled down, so growing never lays anything out again.
  const small = layout.tall.sticker;
  const box = layout.low.sticker;
  const smallScale = box.size > 0 ? small.size / box.size : 1;
  const dy = small.y + small.size / 2 - (box.y + box.size / 2);
  const style = useAnimatedStyle(() => {
    const p = grown.get();
    return { transform: [{ translateY: (1 - p) * dy }, { scale: smallScale + (1 - smallScale) * p }] };
  });

  return (
    <Animated.View style={[styles.box, { left: box.x, top: box.y, width: box.size, height: box.size }, style]}>
      {box.size > 0 && <StickerStage {...stage} size={box.size} stickerRatio={1} backgroundColor={colors.bg} radius={0} />}
      <Confetti burst={confetti} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute' },
});
