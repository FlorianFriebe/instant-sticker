/** Shows the picture and its actual crop line at three times the current canvas scale. */
import { useEffect } from 'react';
import { Image, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { glide } from '../../motion';
import { Colors, LoupeLayout, Space } from '../../theme';
import { useTheme } from '../../ThemeContext';
import type { CornerRadii, LookSettings } from '../../types';
import { LookLayer } from '../ui/LookLayer';
import { CanvasLoupe } from './CanvasLoupe';
import { CropFramePreview } from './CropFramePreview';
import { CropMasks } from './CropMasks';
import type { Box } from './cropMath';
import { magnifyBox, placeLoupe, type LoupePoint } from './loupeMath';

interface CropLoupeProps {
  uri: string | null;
  visible: boolean;
  point: SharedValue<LoupePoint>;
  viewport: Pick<Box, 'width' | 'height'>;
  imgBox: Box;
  cropPx: Box;
  cornerRadiusRatio: number;
  cornerRadii?: CornerRadii;
  look?: LookSettings;
}

export function CropLoupe({ uri, visible, point, viewport, imgBox, cropPx, cornerRadiusRatio, cornerRadii, look }: CropLoupeProps) {
  const { colors } = useTheme();
  const scale = LoupeLayout.cropScale;
  const size = Math.max(0, Math.min(LoupeLayout.cropSize, viewport.width - 2 * Space.xs, viewport.height - 2 * Space.xs));
  const opacity = useSharedValue(0);
  const show = visible && uri !== null;
  useEffect(() => {
    opacity.set(show ? 1 : glide(0));
  }, [opacity, show]);
  const lens = useAnimatedStyle(() => {
    const { x, y } = placeLoupe(point.get(), viewport, size);
    return { transform: [{ translateX: x }, { translateY: y }], opacity: opacity.get() };
  });
  const content = useAnimatedStyle(() => {
    const at = point.get();
    return { transform: [{ translateX: size / 2 - at.x * scale }, { translateY: size / 2 - at.y * scale }] };
  });
  if (!uri) return null;
  const image = magnifyBox(imgBox);
  const crop = magnifyBox(cropPx);
  return (
    <CanvasLoupe size={size} style={lens}>
      <Animated.View style={[styles.source, { width: viewport.width * scale, height: viewport.height * scale }, content]}>
        <LookLayer style={StyleSheet.absoluteFill} look={look}
          lookBounds={[crop.left, crop.top, crop.left + crop.width, crop.top + crop.height]}>
          <Image source={{ uri }} style={[styles.image, image]} resizeMode="stretch" />
        </LookLayer>
        <CropMasks imgBox={image} cropPx={crop} cornerRadiusRatio={cornerRadiusRatio} cornerRadii={cornerRadii} />
        <CropFramePreview cropPx={crop} cornerRadiusRatio={cornerRadiusRatio} cornerRadii={cornerRadii} borderStyle="none"
          borderWidthPx={0} borderColor={colors.accentOnMedia} showGrid={false} />
      </Animated.View>
    </CanvasLoupe>
  );
}

const styles = StyleSheet.create({
  source: { position: 'absolute', backgroundColor: Colors.canvasBg },
  image: { position: 'absolute' },
});
