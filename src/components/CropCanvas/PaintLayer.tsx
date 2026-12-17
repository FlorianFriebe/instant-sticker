/** "Text → Stift" on the canvas: shows the drawn lines and turns touches into new strokes. */
import React, { useRef, useState } from 'react';
import { type GestureResponderEvent, StyleSheet, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import type { PaintStroke } from '../../types';
import { useTheme } from '../../ThemeContext';
import { strokeFromScreen } from '../EditorScreen/look/paintMath';
import { shapePoints, type PenShape } from '../EditorScreen/look/penShapeMath';
import type { Box } from './cropMath';

/** Skip points closer than this (dp) to keep strokes small. */
const MIN_STEP = 2;
/** A tap draws a dot: a line this long. */
const DOT = 0.1;

const toScreen = (imgBox: Box, s: PaintStroke) => {
  const pts = s.points.map((v, i) => (i % 2 === 0 ? imgBox.left + v * imgBox.width : imgBox.top + v * imgBox.height));
  if (pts.length === 2) pts.push(pts[0]! + DOT, pts[1]!);
  return pts.join(',');
};

const line = (key: string, points: string, width: number, color: string, opacity = 1) => (
  <Polyline
    key={key}
    points={points}
    fill="none"
    stroke={color}
    strokeOpacity={opacity}
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);

/** Extra width of the orange halo around the line picked in the element strip (dp). */
const HALO = 8;

/** "Text → Stift" lines as the sticker will show them (under the crop masks). */
export const PaintStrokesView: React.FC<{ imgBox: Box; strokes: PaintStroke[]; highlight?: number | null }> = ({
  imgBox,
  strokes,
  highlight = null,
}) => {
  const { colors } = useTheme();
  if (strokes.length === 0) return null;
  const longSide = Math.max(1, imgBox.width, imgBox.height);
  const picked = highlight !== null ? strokes[highlight] : undefined;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg style={StyleSheet.absoluteFill}>
        {picked ? line('halo', toScreen(imgBox, picked), picked.width * longSide + HALO, colors.selection) : null}
        {strokes.map((s, i) => line(`s${i}`, toScreen(imgBox, s), s.width * longSide, s.color, s.opacity ?? 1))}
      </Svg>
    </View>
  );
};

interface PenLayerProps {
  imgBox: Box;
  color: string;
  /** Line width in dp on screen. */
  size: number;
  onStroke: (stroke: PaintStroke) => void;
  /** "Radierer" on: the touch path is handed to `onErase` instead, drawn as a see-through grey trail. */
  onErase?: ((path: PaintStroke, aspect: number) => void) | null;
  /** Marker (#278): the line is see-through. */
  opacity?: number;
  /** S6: 'circle' / 'rect' pull a shape from the first touch to the finger instead of a free line. */
  shape?: PenShape;
}

/** "Text → Stift": touches draw a line (or erase); it is handed over normalized to the image. */
export const PenLayer: React.FC<PenLayerProps> = ({ imgBox, color, size, onStroke, onErase = null, opacity = 1, shape = 'free' }) => {
  const { colors } = useTheme();
  const [live, setLive] = useState<number[]>([]);
  const points = useRef<number[]>([]);
  /** Page position of this layer's corner, taken at touch down (see BrushLayer). */
  const origin = useRef({ x: 0, y: 0 });

  const add = (e: GestureResponderEvent) => {
    const x = e.nativeEvent.pageX - origin.current.x;
    const y = e.nativeEvent.pageY - origin.current.y;
    const p = points.current;
    const n = p.length;
    if (n >= 2 && Math.hypot(x - p[n - 2]!, y - p[n - 1]!) < MIN_STEP) return;
    // A shape only needs where the finger started and where it is now.
    points.current = shape !== 'free' && n >= 2 ? [p[0]!, p[1]!, x, y] : [...p, x, y];
    setLive(points.current);
  };

  const finish = () => {
    const p = points.current;
    points.current = [];
    setLive([]);
    if (p.length < 2) return;
    const stroke = strokeFromScreen(shaped(p), imgBox, size, color);
    if (onErase) onErase(stroke, Math.max(1, imgBox.width) / Math.max(1, imgBox.height));
    else onStroke(opacity < 1 ? { ...stroke, opacity } : stroke);
  };

  /** Freehand points as drawn; for a shape the circle or rectangle through start and end. */
  const shaped = (p: number[]) =>
    shape === 'free' || onErase || p.length < 4 ? p : shapePoints(shape, p[0]!, p[1]!, p[2]!, p[3]!);
  const drawn = shaped(live);
  const livePts = drawn.length === 2 ? [...drawn, drawn[0]! + DOT, drawn[1]!] : drawn;

  return (
    <View
      style={StyleSheet.absoluteFill}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        points.current = [];
        origin.current = {
          x: e.nativeEvent.pageX - e.nativeEvent.locationX,
          y: e.nativeEvent.pageY - e.nativeEvent.locationY,
        };
        add(e);
      }}
      onResponderMove={add}
      onResponderRelease={finish}
      onResponderTerminate={finish}
      accessibilityLabel={onErase ? 'Radierfläche' : 'Malfläche'}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg style={StyleSheet.absoluteFill}>{livePts.length >= 2 ? line('live', livePts.join(','), size, onErase ? colors.eraserTrail : color, onErase ? 1 : opacity) : null}</Svg>
      </View>
    </View>
  );
};
