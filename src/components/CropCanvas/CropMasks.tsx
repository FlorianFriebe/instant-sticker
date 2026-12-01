import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Colors } from '../../theme';
import type { Box } from './cropMath';

interface CropMasksProps {
  imgBox: Box;
  cropPx: Box;
}

/** Four dimmed rectangles around the crop area (top, bottom, left, right). */
export const CropMasks: React.FC<CropMasksProps> = ({ imgBox, cropPx }) => (
  <>
    <View
      pointerEvents="none"
      style={[
        styles.mask,
        {
          left: imgBox.left,
          top: imgBox.top,
          width: imgBox.width,
          height: Math.max(0, cropPx.top - imgBox.top),
        },
      ]}
    />
    <View
      pointerEvents="none"
      style={[
        styles.mask,
        {
          left: imgBox.left,
          top: cropPx.top + cropPx.height,
          width: imgBox.width,
          height: Math.max(
            0,
            imgBox.top + imgBox.height - (cropPx.top + cropPx.height)
          ),
        },
      ]}
    />
    <View
      pointerEvents="none"
      style={[
        styles.mask,
        {
          left: imgBox.left,
          top: cropPx.top,
          width: Math.max(0, cropPx.left - imgBox.left),
          height: cropPx.height,
        },
      ]}
    />
    <View
      pointerEvents="none"
      style={[
        styles.mask,
        {
          left: cropPx.left + cropPx.width,
          top: cropPx.top,
          width: Math.max(
            0,
            imgBox.left + imgBox.width - (cropPx.left + cropPx.width)
          ),
          height: cropPx.height,
        },
      ]}
    />
  </>
);

const styles = StyleSheet.create({
  mask: {
    position: 'absolute',
    backgroundColor: Colors.canvasMask,
  },
});
