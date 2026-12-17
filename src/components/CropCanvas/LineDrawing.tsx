/** A drawn line layer (#307) inside its box: the stroke as the sticker draws it, scaled with the box. */
import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle } from "react-native-reanimated";
import type { LayerDraft } from "./useLayerGesture";
import Svg, { Polyline, Path, Rect, Ellipse } from 'react-native-svg';
import { smoothPath } from './strokeCurveMath';
import { lineWidthPx, type LineLayer } from '../EditorScreen/text/lineMath';

/** A tap draws a dot: a line this long (px in the box). */
const DOT = 0.1;
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

interface LineDrawingProps {
  item: LineLayer;
  draft: LayerDraft;
  cropW: number;
  cropH: number;
}

/**
 * Fills its (turned, mirrored) box; the drawing is a bit bigger than the box so the round
 * ends never get cut when the box was squeezed.
 */
export const LineDrawing: React.FC<LineDrawingProps> = ({ item, draft, cropW, cropH }) => {
  const bw = item.box.w * cropW;
  const bh = item.box.h * cropH;
  const width = lineWidthPx(item, cropW, cropH);
  const pad = width;
  const liveSize = () => {
    'worklet';
    const current = draft.get();
    const box = item.line.shape && current?.id === item.id ? current.box : item.box;
    return { w: box.w * cropW, h: box.h * cropH };
  };
  const frame = useAnimatedStyle(() => {
    const { w, h } = liveSize();
    return { left: -pad, top: -pad, width: w + 2 * pad, height: h + 2 * pad };
  });
  const rect = useAnimatedProps(() => {
    const { w, h } = liveSize();
    return { width: w, height: h };
  });
  const ellipse = useAnimatedProps(() => {
    const { w, h } = liveSize();
    return { cx: pad + w / 2, cy: pad + h / 2, rx: w / 2, ry: h / 2 };
  });
  // Mirroring is done by the box around it, so the points stay as drawn.
  const pts = item.line.points.map((v, i) => (i % 2 === 0 ? v * bw : v * bh) + pad);
  if (pts.length === 2) pts.push(pts[0]! + DOT, pts[1]!);
  return (
    <Animated.View pointerEvents="none" style={[styles.frame, frame]}>
      <Svg style={StyleSheet.absoluteFill}>
        {item.line.shape === 'rect' ? <AnimatedRect x={pad} y={pad} animatedProps={rect} fill="none" stroke={item.line.color} strokeWidth={width} strokeOpacity={item.line.opacity ?? 1} strokeLinejoin="miter" /> :
          item.line.shape === 'circle' ? <AnimatedEllipse animatedProps={ellipse} fill="none" stroke={item.line.color} strokeWidth={width} strokeOpacity={item.line.opacity ?? 1} /> :
          item.line.smooth ? <Path d={smoothPath(pts)} fill="none" stroke={item.line.color} strokeWidth={width} strokeOpacity={item.line.opacity ?? 1} strokeLinecap="round" strokeLinejoin="round" /> :
          <Polyline points={pts.join(',')} fill="none" stroke={item.line.color} strokeOpacity={item.line.opacity ?? 1} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />}
      </Svg>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  frame: { position: 'absolute' },
});
