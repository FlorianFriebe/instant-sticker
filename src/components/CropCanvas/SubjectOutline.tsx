import React from 'react';
import { Image, StyleSheet } from 'react-native';
import type { Box } from './cropMath';

interface SubjectOutlineProps {
  /** Cut-out PNG (transparent background). */
  uri: string;
  imgBox: Box;
  /** Outline thickness on screen (dp). */
  radius: number;
  color: string;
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
export const SubjectOutline: React.FC<SubjectOutlineProps> = ({ uri, imgBox, radius, color }) => (
  <>
    {OFFSETS.map(({ dx, dy }, i) => (
      <Image
        key={i}
        source={{ uri }}
        resizeMode="stretch"
        style={[
          styles.copy,
          {
            left: imgBox.left + dx * radius,
            top: imgBox.top + dy * radius,
            width: imgBox.width,
            height: imgBox.height,
            tintColor: color,
          },
        ]}
      />
    ))}
  </>
);

const styles = StyleSheet.create({
  copy: { position: 'absolute' },
});
