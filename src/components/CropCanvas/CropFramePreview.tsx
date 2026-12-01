import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, FontWeight } from '../../theme';
import type { BorderStyle } from '../../types';
import { type Box, clamp } from './cropMath';

interface CropFramePreviewProps {
  cropPx: Box;
  cornerRadiusRatio: number;
  borderStyle: BorderStyle;
  borderWidthPx: number;
  topText: string;
  bottomText: string;
  textSizeScale: number;
}

/** Live preview of the sticker frame: corners, border, thirds grid and meme text. */
export const CropFramePreview: React.FC<CropFramePreviewProps> = ({
  cropPx,
  cornerRadiusRatio,
  borderStyle,
  borderWidthPx,
  topText,
  bottomText,
  textSizeScale,
}) => {
  const minCropSide = Math.min(cropPx.width, cropPx.height);
  const previewRadius = minCropSide * cornerRadiusRatio;
  const maxCropSide = Math.max(1, Math.max(cropPx.width, cropPx.height));
  const previewScaleFrom512 = maxCropSide / 512;
  const previewBorderWidth =
    borderStyle === 'none'
      ? 0
      : Math.max(1.5, borderWidthPx * previewScaleFrom512);
  const previewBorderColor =
    borderStyle === 'white'
      ? Colors.stickerBorderWhite
      : borderStyle === 'black'
      ? Colors.stickerBorderBlack
      : 'transparent';

  const previewFontSize = clamp(minCropSide * 0.145 * textSizeScale, 11, 38);
  const memeTextSize = {
    fontSize: previewFontSize,
    lineHeight: previewFontSize * 1.1,
  };

  return (
    <View
      pointerEvents="none"
      style={[
        styles.cropBox,
        {
          left: cropPx.left,
          top: cropPx.top,
          width: cropPx.width,
          height: cropPx.height,
          borderRadius: previewRadius,
          borderWidth: previewBorderWidth > 0 ? previewBorderWidth : 1.5,
          borderColor:
            previewBorderWidth > 0 ? previewBorderColor : Colors.whatsapp,
        },
      ]}
    >
      <View style={[styles.gridLineV, { left: '33.33%' }]} />
      <View style={[styles.gridLineV, { left: '66.66%' }]} />
      <View style={[styles.gridLineH, { top: '33.33%' }]} />
      <View style={[styles.gridLineH, { top: '66.66%' }]} />

      {topText.trim().length > 0 && (
        <Text numberOfLines={2} style={[styles.memeTextTop, memeTextSize]}>
          {topText.trim().toUpperCase()}
        </Text>
      )}
      {bottomText.trim().length > 0 && (
        <Text numberOfLines={2} style={[styles.memeTextBottom, memeTextSize]}>
          {bottomText.trim().toUpperCase()}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  cropBox: {
    position: 'absolute',
    overflow: 'hidden',
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: Colors.canvasGridLine,
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.canvasGridLine,
  },
  memeTextTop: {
    position: 'absolute',
    top: '4%',
    left: 6,
    right: 6,
    textAlign: 'center',
    color: Colors.white,
    fontWeight: FontWeight.black,
    textShadowColor: Colors.black,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 5,
  },
  memeTextBottom: {
    position: 'absolute',
    bottom: '5%',
    left: 6,
    right: 6,
    textAlign: 'center',
    color: Colors.white,
    fontWeight: FontWeight.black,
    textShadowColor: Colors.black,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 5,
  },
});
