/** The lens while painting in "Freistellen": the spot under the finger, enlarged, with the pen's size. */
import { Image, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useTheme } from '../../ThemeContext';
import { Colors, LoupeLayout, Radii, Space } from '../../theme';
import { CanvasLoupe } from './CanvasLoupe';
import type { Box } from './cropMath';
import { CutoutStage } from './CutoutStage';
import type { LiveStroke } from './liveStroke';
import { magnifyBox, placeLoupe, type LoupePoint } from './loupeMath';

interface CutoutLoupeProps {
  uri: string;
  cutoutUri: string | null;
  scrim: string;
  imgBox: Box;
  viewport: Pick<Box, 'width' | 'height'>;
  point: SharedValue<LoupePoint>;
  live: LiveStroke;
  /** Pen diameter on the canvas (dp). */
  penSize: number;
}

const MIN_SCALE = 1.2;
/** The pen circle takes at most this share of the lens. */
const PEN_SHARE = 0.5;
const NO_GLOW: number[][] = [];

export function CutoutLoupe({ uri, cutoutUri, scrim, imgBox, viewport, point, live, penSize }: CutoutLoupeProps) {
  const { colors } = useTheme();
  const size = Math.max(0, Math.min(LoupeLayout.cropSize, viewport.width - 2 * Space.xs, viewport.height - 2 * Space.xs));
  // A wide pen is enlarged less, so its surroundings stay visible.
  const scale = Math.max(MIN_SCALE, Math.min(LoupeLayout.cropScale, (size * PEN_SHARE) / penSize));
  const lens = useAnimatedStyle(() => {
    const { x, y } = placeLoupe(point.get(), viewport, size);
    return { transform: [{ translateX: x }, { translateY: y }] };
  });
  const content = useAnimatedStyle(() => {
    const at = point.get();
    return { transform: [{ translateX: size / 2 - at.x * scale }, { translateY: size / 2 - at.y * scale }] };
  });
  const image = magnifyBox(imgBox, scale);
  const pen = Math.min(size, penSize * scale);
  return (
    <CanvasLoupe size={size} style={lens}>
      <Animated.View style={[styles.source, { width: viewport.width * scale, height: viewport.height * scale }, content]}>
        <Image source={{ uri }} style={[styles.image, image]} resizeMode="stretch" fadeDuration={0} />
        {cutoutUri ? (
          <>
            <View style={[styles.image, image, { backgroundColor: scrim }]} />
            <Image source={{ uri: cutoutUri }} style={[styles.image, image]} resizeMode="stretch" fadeDuration={0} />
          </>
        ) : null}
        <CutoutStage uri={uri} imgBox={image} scrim={scrim} glow={NO_GLOW} pending={[]} live={live} dots={null} />
      </Animated.View>
      <View
        style={[styles.pen, { left: (size - pen) / 2, top: (size - pen) / 2, width: pen, height: pen, borderColor: colors.accent }]}
      />
    </CanvasLoupe>
  );
}

const styles = StyleSheet.create({
  source: { position: 'absolute', backgroundColor: Colors.canvasBg },
  image: { position: 'absolute' },
  pen: { position: 'absolute', borderRadius: Radii.pill, borderWidth: 1.5 },
});
