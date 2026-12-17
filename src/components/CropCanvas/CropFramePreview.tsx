import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Colors } from '../../theme';
import { BorderPreview } from './BorderPreview';
import type { BorderKind, BorderStyle } from '../../types';
import type { Box } from './cropMath';

interface CropFramePreviewProps {
  cropPx: Box;
  cornerRadiusRatio: number;
  borderStyle: BorderStyle;
  borderWidthPx: number;
  borderKind?: BorderKind;
  borderGapPx?: number;
  borderColor: string;
  showGrid?: boolean;
  /** "Vorschau": no orange frame line when the sticker has no border. */
  bare?: boolean;
}

/** Live preview of the sticker frame: corners, border and thirds grid. Meme text lives in MemeTextLayer. */
export const CropFramePreview: React.FC<CropFramePreviewProps> = ({
  cropPx,
  cornerRadiusRatio,
  borderStyle,
  borderWidthPx,
  borderKind = 'smooth',
  borderGapPx = 0,
  borderColor,
  showGrid = true,
  bare = false,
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


  const external = previewBorderWidth > 0 && (borderKind !== 'smooth' || borderGapPx > 0);
  return (
    <>
    {external && <BorderPreview box={cropPx} radius={previewRadius} width={previewBorderWidth} gap={borderGapPx * previewScaleFrom512} color={previewBorderColor} kind={borderKind} />}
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
          borderWidth: external ? 0 : previewBorderWidth > 0 ? previewBorderWidth : 1.5,
          borderColor:
            previewBorderWidth > 0 ? previewBorderColor : bare ? 'transparent' : Colors.whatsapp,
        },
      ]}
    >
      {showGrid ? (
        <>
          <View style={[styles.gridLineV, { left: '33.33%' }]} />
          <View style={[styles.gridLineV, { left: '66.66%' }]} />
          <View style={[styles.gridLineH, { top: '33.33%' }]} />
          <View style={[styles.gridLineH, { top: '66.66%' }]} />
        </>
      ) : null}
    </View>
    </>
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
});
