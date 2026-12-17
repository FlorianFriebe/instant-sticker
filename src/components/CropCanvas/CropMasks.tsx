import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Colors } from '../../theme';
import type { CornerRadii } from '../../types';
import { resolveRadii, roundedStyle, scaleRadii } from '../EditorScreen/crop/cornerRoundingMath';
import type { Box } from './cropMath';

interface CropMasksProps {
  imgBox: Box;
  cropPx: Box;
  /** Rounding of the sticker (share of the shorter crop side): the corners outside it are dimmed too. */
  cornerRadiusRatio: number;
  cornerRadii?: CornerRadii;
  /** "Vorschau": cover instead of dim, so only the sticker shows. */
  solid?: boolean;
}

/**
 * Dims everything of the picture that will not be in the sticker: around the crop area and the
 * corners cut off by the rounding, so the rounding in use is easy to see. One ring with a very wide
 * border whose inner edge is the rounded crop shape, clipped to the picture.
 */
export const CropMasks: React.FC<CropMasksProps> = ({ imgBox, cropPx, cornerRadiusRatio, cornerRadii, solid = false }) => {
  const radii = scaleRadii(resolveRadii(cornerRadiusRatio, cornerRadii), Math.min(cropPx.width, cropPx.height));
  // Wide enough to cover the whole picture from any crop position.
  const ring = imgBox.width + imgBox.height;
  return (
    <View
      pointerEvents="none"
      style={[styles.clip, { left: imgBox.left, top: imgBox.top, width: imgBox.width, height: imgBox.height }]}
    >
      <View
        style={[
          styles.ring,
          {
            left: cropPx.left - imgBox.left - ring,
            top: cropPx.top - imgBox.top - ring,
            width: cropPx.width + ring * 2,
            height: cropPx.height + ring * 2,
            borderWidth: ring,
            // Inner radius = outer radius - border width = the sticker's rounding.
            ...roundedStyle([radii[0] + ring, radii[1] + ring, radii[2] + ring, radii[3] + ring]),
          },
          solid ? styles.solid : null,
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  clip: { position: 'absolute', overflow: 'hidden' },
  ring: { position: 'absolute', borderColor: Colors.canvasMask },
  solid: { borderColor: Colors.canvasBg },
});
