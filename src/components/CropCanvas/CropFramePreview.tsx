import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, MemeFonts } from '../../theme';
import type { BorderStyle, MemeTextStyle, OutlineWidth } from '../../types';
import { type Box, clamp } from './cropMath';

interface CropFramePreviewProps {
  cropPx: Box;
  cornerRadiusRatio: number;
  borderStyle: BorderStyle;
  borderWidthPx: number;
  topText: string;
  bottomText: string;
  textSizeScale: number;
  borderColor: string;
  textStyle?: MemeTextStyle;
}

/** Text-shadow radius approximating the native outline width (preview only). */
const OUTLINE_SHADOW: Record<OutlineWidth, number> = { none: 0, thin: 2, medium: 3.5, thick: 5 };

/** Live preview of the sticker frame: corners, border, thirds grid and meme text. */
export const CropFramePreview: React.FC<CropFramePreviewProps> = ({
  cropPx,
  cornerRadiusRatio,
  borderStyle,
  borderWidthPx,
  topText,
  bottomText,
  textSizeScale,
  borderColor,
  textStyle,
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
      : borderStyle === 'custom'
      ? borderColor
      : 'transparent';

  const previewFontSize = clamp(minCropSide * 0.145 * textSizeScale, 11, 38);
  const shadow = textStyle ? OUTLINE_SHADOW[textStyle.outlineWidth] : OUTLINE_SHADOW.thick;
  const memeTextSize = {
    fontSize: previewFontSize,
    lineHeight: previewFontSize * 1.1,
    ...(textStyle
      ? {
          fontFamily: MemeFonts[textStyle.font],
          color: textStyle.color,
          fontWeight: textStyle.bold ? ('700' as const) : ('400' as const),
          fontStyle: textStyle.italic ? ('italic' as const) : ('normal' as const),
          textDecorationLine:
            textStyle.underline && textStyle.strike
              ? ('underline line-through' as const)
              : textStyle.underline
              ? ('underline' as const)
              : textStyle.strike
              ? ('line-through' as const)
              : ('none' as const),
          textShadowColor: shadow > 0 ? textStyle.outlineColor : 'transparent',
        }
      : null),
    textShadowRadius: shadow,
  };
  const display = (t: string) => (textStyle && !textStyle.caps ? t.trim() : t.trim().toUpperCase());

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
          {display(topText)}
        </Text>
      )}
      {bottomText.trim().length > 0 && (
        <Text numberOfLines={2} style={[styles.memeTextBottom, memeTextSize]}>
          {display(bottomText)}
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
    fontFamily: MemeFonts.meme,
    textShadowColor: Colors.black,
    textShadowOffset: { width: 0, height: 0 },
  },
  memeTextBottom: {
    position: 'absolute',
    bottom: '5%',
    left: 6,
    right: 6,
    textAlign: 'center',
    color: Colors.white,
    fontFamily: MemeFonts.meme,
    textShadowColor: Colors.black,
    textShadowOffset: { width: 0, height: 0 },
  },
});
