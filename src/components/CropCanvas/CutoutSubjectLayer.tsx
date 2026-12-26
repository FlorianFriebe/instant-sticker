/** The editor picture and, on top of the dimmed photo, the cut-out subject with its outline. */
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useTheme } from '../../ThemeContext';
import { Elevation } from '../../theme';
import type { BrushStroke, LoadedMedia, LookSettings } from '../../types';
import { LookLayer } from '../ui/LookLayer';
import type { Box } from './cropMath';
import type { LiveStroke } from './liveStroke';
import { SubjectOutline } from './SubjectOutline';
import { SwapImage } from './SwapImage';
import { useCutoutArrival } from './useCutoutArrival';

interface CutoutSubjectLayerProps {
  media: LoadedMedia;
  imgBox: Box;
  look?: LookSettings;
  lookBounds: readonly [number, number, number, number];
  tiltPreviewDeg: number;
  cutoutUri: string | null;
  cutoutPeeking: boolean;
  liftNonce: number;
  /** A subject was recognised (it lifts off); false when everything is painted by hand. */
  lifts: boolean;
  onReveal?: (run: number) => void;
  /** Pen strokes the cut-out does not have yet; the outline follows them. */
  pendingStrokes?: BrushStroke[];
  live: LiveStroke;
  /** This cut-out picture has fully replaced the one before. */
  onCutoutShown?: (uri: string) => void;
  subjectOutline: { color: string; radius512: number; clipAtEdge: boolean } | null;
  stickerPx: number;
  cutoutBackdrop: { opacity: number; tint: string | null; solid?: boolean } | null;
}

export const CutoutSubjectLayer: React.FC<CutoutSubjectLayerProps> = ({
  media,
  imgBox,
  look,
  lookBounds,
  tiltPreviewDeg,
  cutoutUri,
  cutoutPeeking,
  liftNonce,
  lifts,
  onReveal,
  pendingStrokes,
  live,
  onCutoutShown,
  subjectOutline,
  stickerPx,
  cutoutBackdrop,
}) => {
  const { colors } = useTheme();
  const arrival = useCutoutArrival({ cutoutUri, peeking: cutoutPeeking, liftNonce, lifts, onReveal });
  const { opacity, outline, lift } = arrival;

  const cutoutOpacityStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  const outlineStyle = useAnimatedStyle(() => ({ opacity: outline.get() }));
  const liftStyle = useAnimatedStyle(() => ({ transform: [{ scale: lift.get() }] }));
  const liftShadowStyle = useAnimatedStyle(() => ({ boxShadow: lift.get() > 1.002 ? Elevation.layerLift : '' }));
  const solidFactor = cutoutBackdrop?.solid ? cutoutBackdrop.opacity : 1;

  const tiltStyle = tiltPreviewDeg ? { transform: [{ rotate: `${tiltPreviewDeg}deg` }] } : null;
  const imageBox = { left: 0, top: 0, width: imgBox.width, height: imgBox.height };
  const solidBackdrop = Boolean(cutoutBackdrop?.solid && cutoutBackdrop.tint);
  const showBackdrop = cutoutBackdrop ? cutoutBackdrop.opacity > 0 : true;

  return (
    <>
      <LookLayer style={StyleSheet.absoluteFill} look={look} lookBounds={lookBounds}>
        <View style={[styles.media, imgBox, styles.clip]}>
          <Image
            source={{ uri: media.uri }}
            testID="cutout-original-image"
            style={[styles.media, imageBox, tiltStyle]}
            resizeMode="stretch"
          />
        </View>
      </LookLayer>
      {cutoutUri ? (
        <Animated.View pointerEvents="none" testID="cutout-subject-layer" style={[StyleSheet.absoluteFill, cutoutOpacityStyle]}>
          {showBackdrop ? (
            <View
              testID="cutout-backdrop-layer"
              style={[
                styles.media,
                imgBox,
                {
                  backgroundColor: solidBackdrop && cutoutBackdrop?.tint ? cutoutBackdrop.tint : colors.cutoutScrim,
                  opacity: solidFactor,
                },
              ]}
            />
          ) : null}
          <Animated.View testID="cutout-lift-group" style={[StyleSheet.absoluteFill, liftStyle]}>
            {subjectOutline ? (
              <Animated.View style={[StyleSheet.absoluteFill, outlineStyle]}>
                <SubjectOutline
                  uri={cutoutUri}
                  imgBox={imgBox}
                  radius={subjectOutline.radius512 * stickerPx}
                  color={subjectOutline.color}
                  clipAtEdge={subjectOutline.clipAtEdge}
                  pending={pendingStrokes}
                  live={live}
                />
              </Animated.View>
            ) : null}
            <LookLayer style={StyleSheet.absoluteFill} look={look} lookBounds={lookBounds}>
              <Animated.View style={[styles.media, imgBox, liftShadowStyle]}>
                <View style={[StyleSheet.absoluteFill, styles.clip]}>
                  <SwapImage uri={cutoutUri} testID="cutout-result-image" style={[styles.media, imageBox, tiltStyle]} onShown={arrival.onShown} onSettled={onCutoutShown} />
                </View>
              </Animated.View>
            </LookLayer>
          </Animated.View>
        </Animated.View>
      ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  media: { position: 'absolute' },
  clip: { overflow: 'hidden' },
});
