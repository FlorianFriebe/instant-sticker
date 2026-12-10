/** Lets the picture glide from its old box to the new one (tool sheet folds or opens) instead of jumping. */
import { useLayoutEffect, useRef } from 'react';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Motion } from '../../theme';
import { boxGlideFrom } from './boxGlideMath';
import type { Box } from './cropMath';

export function useBoxGlide(imgBox: Box, canvas: { width: number; height: number }) {
  const scale = useSharedValue(1);
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const last = useRef<{ box: Box; canvasW: number } | null>(null);

  useLayoutEffect(() => {
    const prev = last.current;
    last.current = { box: imgBox, canvasW: canvas.width };
    const g = boxGlideFrom(prev?.box ?? null, imgBox, prev?.canvasW ?? 0, canvas.width, canvas.height);
    if (!g) return;
    // Same spring as the sheet, so picture and sheet move as one.
    scale.set(g.scale);
    dx.set(g.dx);
    dy.set(g.dy);
    scale.set(withSpring(1, Motion.snap));
    dx.set(withSpring(0, Motion.snap));
    dy.set(withSpring(0, Motion.snap));
  }, [imgBox, canvas.width, canvas.height, scale, dx, dy]);

  return useAnimatedStyle(() => ({
    transform: [{ translateX: dx.get() }, { translateY: dy.get() }, { scale: scale.get() }],
  }));
}
