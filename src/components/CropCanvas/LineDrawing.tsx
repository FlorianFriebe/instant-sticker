/** A drawn line layer (#307) inside its box: the stroke as the sticker draws it, scaled with the box. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { lineWidthPx, type LineLayer } from '../EditorScreen/text/lineMath';

/** A tap draws a dot: a line this long (px in the box). */
const DOT = 0.1;

interface LineDrawingProps {
  item: LineLayer;
  cropW: number;
  cropH: number;
}

/**
 * Fills its (turned, mirrored) box; the drawing is a bit bigger than the box so the round
 * ends never get cut when the box was squeezed.
 */
export const LineDrawing: React.FC<LineDrawingProps> = ({ item, cropW, cropH }) => {
  const bw = item.box.w * cropW;
  const bh = item.box.h * cropH;
  const width = lineWidthPx(item, cropW, cropH);
  const pad = width;
  // Mirroring is done by the box around it, so the points stay as drawn.
  const pts = item.line.points.map((v, i) => (i % 2 === 0 ? v * bw : v * bh) + pad);
  if (pts.length === 2) pts.push(pts[0]! + DOT, pts[1]!);
  return (
    <View pointerEvents="none" style={[styles.frame, { left: -pad, top: -pad, width: bw + 2 * pad, height: bh + 2 * pad }]}>
      <Svg style={StyleSheet.absoluteFill}>
        <Polyline
          points={pts.join(',')}
          fill="none"
          stroke={item.line.color}
          strokeOpacity={item.line.opacity ?? 1}
          strokeWidth={width}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  frame: { position: 'absolute' },
});
