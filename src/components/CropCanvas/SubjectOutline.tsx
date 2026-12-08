/** Editor preview of the outline around a cut-out subject. */
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { Box } from './cropMath';

interface SubjectOutlineProps {
  /** Cut-out PNG (transparent background). */
  uri: string;
  imgBox: Box;
  /** Outline thickness on screen (dp). */
  radius: number;
  color: string;
  /** "Schnitt": the outline stops at the picture's edge, as the sticker does it. */
  clipAtEdge: boolean;
}

const STEPS = 16;
const OFFSETS = Array.from({ length: STEPS }, (_, i) => {
  const a = (2 * Math.PI * i) / STEPS;
  return { dx: Math.cos(a), dy: Math.sin(a) };
});

/**
 * Preview of the sticker outline: the cut-out tinted in the outline colour and
 * stamped around a circle, like WebpStickerEngine does on the 512 canvas.
 */
export const SubjectOutline: React.FC<SubjectOutlineProps> = ({ uri, imgBox, radius, color, clipAtEdge }) => {
  // Clipped: the copies sit in a box of the picture's size that cuts off what reaches past it.
  const origin = clipAtEdge ? { left: 0, top: 0 } : { left: imgBox.left, top: imgBox.top };
  const copies = OFFSETS.map(({ dx, dy }, i) => (
    <Image
      key={i}
      source={{ uri }}
      resizeMode="stretch"
      style={[
        styles.copy,
        {
          left: origin.left + dx * radius,
          top: origin.top + dy * radius,
          width: imgBox.width,
          height: imgBox.height,
          tintColor: color,
        },
      ]}
    />
  ));
  if (!clipAtEdge) return <>{copies}</>;
  return (
    <View
      pointerEvents="none"
      style={[styles.clip, { left: imgBox.left, top: imgBox.top, width: imgBox.width, height: imgBox.height }]}
    >
      {copies}
    </View>
  );
};

const styles = StyleSheet.create({
  copy: { position: 'absolute' },
  clip: { position: 'absolute', overflow: 'hidden' },
});
