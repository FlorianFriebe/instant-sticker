import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { HandleSize } from '../../theme';
import type { Box } from './cropMath';

interface CropHandlesProps {
  cropPx: Box;
}

/** Visual corner + edge handles (touch handling lives in useCropGestures). */
export const CropHandles: React.FC<CropHandlesProps> = ({ cropPx }) => {
  const { colors } = useTheme();
  const corner = { borderColor: colors.accentOnMedia };
  const edge = { backgroundColor: colors.accentOnMedia };
  return (
    <View
      pointerEvents="none"
      style={[
        styles.handlesOverlay,
        {
          left: cropPx.left,
          top: cropPx.top,
          width: cropPx.width,
          height: cropPx.height,
        },
      ]}
    >
      <View style={[styles.cornerHandle, styles.cornerTL, corner]} />
      <View style={[styles.cornerHandle, styles.cornerTR, corner]} />
      <View style={[styles.cornerHandle, styles.cornerBL, corner]} />
      <View style={[styles.cornerHandle, styles.cornerBR, corner]} />
  
      {cropPx.width > 56 && (
        <>
          <View style={[styles.edgePillH, styles.edgeTop, edge]} />
          <View style={[styles.edgePillH, styles.edgeBottom, edge]} />
        </>
      )}
      {cropPx.height > 56 && (
        <>
          <View style={[styles.edgePillV, styles.edgeLeft, edge]} />
          <View style={[styles.edgePillV, styles.edgeRight, edge]} />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  handlesOverlay: {
    position: 'absolute',
  },
  cornerHandle: {
    position: 'absolute',
    width: 22,
    height: 22,
  },
  cornerTL: {
    top: -3,
    left: -3,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 5,
  },
  cornerTR: {
    top: -3,
    right: -3,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 5,
  },
  cornerBL: {
    bottom: -3,
    left: -3,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 5,
  },
  cornerBR: {
    bottom: -3,
    right: -3,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 5,
  },
  edgePillH: {
    position: 'absolute',
    width: HandleSize.cropPillLength,
    height: HandleSize.cropPillThickness,
    borderRadius: HandleSize.cropPillThickness / 2,
    left: '50%',
    marginLeft: -HandleSize.cropPillLength / 2,
  },
  edgeTop: {
    top: -2.5,
  },
  edgeBottom: {
    bottom: -2.5,
  },
  edgePillV: {
    position: 'absolute',
    width: HandleSize.cropPillThickness,
    height: HandleSize.cropPillLength,
    borderRadius: HandleSize.cropPillThickness / 2,
    top: '50%',
    marginTop: -HandleSize.cropPillLength / 2,
  },
  edgeLeft: {
    left: -2.5,
  },
  edgeRight: {
    right: -2.5,
  },
});
