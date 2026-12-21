/** Renders the editor picture, cutout subject layer, peek crossfade, and subject-lift animation. */
import React, { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { haptic, quickGlide } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Elevation, Motion } from '../../theme';
import type { LoadedMedia, LookSettings } from '../../types';
import { LookLayer } from '../ui/LookLayer';
import type { Box } from './cropMath';
import { SubjectOutline } from './SubjectOutline';

const LIFT_RISE_MS = 90;
const MAX_SEEN_URIS = 64;

/**
 * Tracks cutout URIs across tab switches so Subject Lift only fires once when a
 * genuinely new cutout result arrives while not peeking (never on restored drafts,
 * peek release, or returning from Trimmen).
 */
export function useSubjectLiftGate(
  cutoutUri: string | null,
  cutoutPeeking: boolean,
  cutoutWorking: boolean
): number {
  const [gate, setGate] = useState(() => ({
    seenUris: cutoutUri ? [cutoutUri] : ([] as string[]),
    prevUri: cutoutUri,
    prevWorking: cutoutWorking,
    liftNonce: 0,
    nextNonce: 0,
  }));

  if (cutoutUri !== gate.prevUri || cutoutWorking !== gate.prevWorking) {
    if (!cutoutUri) {
      setGate({
        seenUris: gate.seenUris,
        prevUri: null,
        prevWorking: cutoutWorking,
        liftNonce: 0,
        nextNonce: gate.nextNonce,
      });
    } else {
      const alreadySeen = gate.seenUris.includes(cutoutUri);
      const nextSeen = alreadySeen
        ? gate.seenUris
        : [...gate.seenUris.slice(-(MAX_SEEN_URIS - 1)), cutoutUri];
      const isNewArrival = gate.prevUri === null || gate.prevWorking;
      const shouldLift = !alreadySeen && isNewArrival && !cutoutPeeking;
      const nextNonce = shouldLift ? gate.nextNonce + 1 : gate.nextNonce;
      setGate({
        seenUris: nextSeen,
        prevUri: cutoutUri,
        prevWorking: cutoutWorking,
        liftNonce: shouldLift ? nextNonce : gate.liftNonce,
        nextNonce,
      });
    }
  }

  return gate.liftNonce;
}

interface CutoutSubjectLayerProps {
  media: LoadedMedia;
  imgBox: Box;
  look?: LookSettings;
  lookBounds: readonly [number, number, number, number];
  tiltPreviewDeg: number;
  cutoutUri: string | null;
  cutoutPeeking: boolean;
  liftNonce: number;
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
  subjectOutline,
  stickerPx,
  cutoutBackdrop,
}) => {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();

  const cutoutOpacity = useSharedValue(cutoutUri && !cutoutPeeking ? 1 : 0);
  const backdropDim = useSharedValue(cutoutUri ? 1 : 0);
  const liftScale = useSharedValue(1);

  const prevPeekingRef = useRef(cutoutPeeking);
  const prevHasCutoutRef = useRef(false);
  const lastLiftedNonceRef = useRef(0);

  useEffect(() => {
    const hasCutout = Boolean(cutoutUri);
    const wasPeeking = prevPeekingRef.current;
    const hadCutout = prevHasCutoutRef.current;
    prevPeekingRef.current = cutoutPeeking;
    prevHasCutoutRef.current = hasCutout;

    if (!hasCutout) {
      cancelAnimation(cutoutOpacity);
      cancelAnimation(backdropDim);
      cancelAnimation(liftScale);
      cutoutOpacity.set(0);
      backdropDim.set(0);
      liftScale.set(1);
      return;
    }

    const isNewLift = liftNonce > 0 && liftNonce !== lastLiftedNonceRef.current && !cutoutPeeking;
    if (isNewLift) {
      lastLiftedNonceRef.current = liftNonce;
      haptic('snap');
      cancelAnimation(cutoutOpacity);
      cancelAnimation(backdropDim);
      cancelAnimation(liftScale);
      if (reduceMotion) {
        cutoutOpacity.set(1);
        backdropDim.set(1);
        liftScale.set(1);
      } else {
        cutoutOpacity.set(0);
        cutoutOpacity.set(quickGlide(1));
        backdropDim.set(0);
        backdropDim.set(quickGlide(1));
        liftScale.set(1);
        liftScale.set(
          withSequence(
            withTiming(Motion.cutoutLiftScale, { duration: LIFT_RISE_MS }),
            withSpring(1, Motion.cutoutLift)
          )
        );
      }
      return;
    }

    if (!hadCutout) {
      cancelAnimation(cutoutOpacity);
      cancelAnimation(backdropDim);
      cancelAnimation(liftScale);
      cutoutOpacity.set(cutoutPeeking ? 0 : 1);
      backdropDim.set(1);
      liftScale.set(1);
      return;
    }

    if (cutoutPeeking !== wasPeeking) {
      const target = cutoutPeeking ? 0 : 1;
      cancelAnimation(cutoutOpacity);
      cutoutOpacity.set(reduceMotion ? target : quickGlide(target));
      if (cutoutPeeking) {
        cancelAnimation(liftScale);
        liftScale.set(reduceMotion ? 1 : quickGlide(1));
      }
    }
  }, [cutoutUri, cutoutPeeking, liftNonce, reduceMotion, cutoutOpacity, backdropDim, liftScale]);

  useEffect(
    () => () => {
      cancelAnimation(cutoutOpacity);
      cancelAnimation(backdropDim);
      cancelAnimation(liftScale);
    },
    [cutoutOpacity, backdropDim, liftScale]
  );

  const cutoutOpacityStyle = useAnimatedStyle(() => ({
    opacity: cutoutOpacity.get(),
  }));

  const solidFactor = cutoutBackdrop?.solid ? cutoutBackdrop.opacity : 1;
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropDim.get() * solidFactor,
  }));

  const liftStyle = useAnimatedStyle(() => ({
    transform: [{ scale: liftScale.get() }],
  }));

  const liftShadowStyle = useAnimatedStyle(() => ({
    boxShadow: liftScale.get() > 1.002 ? Elevation.layerLift : '',
  }));

  const tiltStyle = tiltPreviewDeg ? { transform: [{ rotate: `${tiltPreviewDeg}deg` }] } : null;
  const imageBox = { left: 0, top: 0, width: imgBox.width, height: imgBox.height };
  const solidBackdrop = Boolean(cutoutBackdrop?.solid && cutoutBackdrop.tint);
  const showBackdrop = cutoutBackdrop ? cutoutBackdrop.opacity > 0 : true;

  if (!cutoutUri) {
    return (
      <LookLayer style={StyleSheet.absoluteFill} look={look} lookBounds={lookBounds}>
        <View style={[styles.media, imgBox, styles.clip]}>
          <Image source={{ uri: media.uri }} style={[styles.media, imageBox, tiltStyle]} resizeMode="stretch" />
        </View>
      </LookLayer>
    );
  }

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
      <Animated.View pointerEvents="none" testID="cutout-subject-layer" style={[StyleSheet.absoluteFill, cutoutOpacityStyle]}>
        {showBackdrop ? (
          <Animated.View
            pointerEvents="none"
            testID="cutout-backdrop-layer"
            style={[
              styles.media,
              imgBox,
              { backgroundColor: solidBackdrop && cutoutBackdrop?.tint ? cutoutBackdrop.tint : colors.cutoutScrim },
              backdropStyle,
            ]}
          />
        ) : null}
        <Animated.View pointerEvents="none" testID="cutout-lift-group" style={[StyleSheet.absoluteFill, liftStyle]}>
          {subjectOutline ? (
            <SubjectOutline
              uri={cutoutUri}
              imgBox={imgBox}
              radius={subjectOutline.radius512 * stickerPx}
              color={subjectOutline.color}
              clipAtEdge={subjectOutline.clipAtEdge}
            />
          ) : null}
          <LookLayer style={StyleSheet.absoluteFill} look={look} lookBounds={lookBounds}>
            <Animated.View style={[styles.media, imgBox, liftShadowStyle]}>
              <View style={[StyleSheet.absoluteFill, styles.clip]}>
                <Image
                  source={{ uri: cutoutUri }}
                  testID="cutout-result-image"
                  style={[styles.media, imageBox, tiltStyle]}
                  resizeMode="stretch"
                />
              </View>
            </Animated.View>
          </LookLayer>
        </Animated.View>
      </Animated.View>
    </>
  );
};

const styles = StyleSheet.create({
  media: { position: 'absolute' },
  clip: { overflow: 'hidden' },
});
