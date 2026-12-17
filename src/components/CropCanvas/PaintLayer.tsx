/** "Text → Stift" on the canvas: turns touches into new strokes (the lines themselves are layers, #307). */
import React, { useRef, useState } from 'react';
import { type GestureResponderEvent, StyleSheet, View } from 'react-native';
import Svg, { Polyline, Path, Rect, Ellipse } from 'react-native-svg';
import type { PaintStroke } from '../../types';
import { Motion } from '../../theme';
import { useTheme } from '../../ThemeContext';
import { strokeFromScreen } from '../EditorScreen/look/paintMath';
import { dampPoint, smoothPath } from './strokeCurveMath';
import { type PenShape } from '../EditorScreen/look/penShapeMath';
import type { Box } from './cropMath';

/** Skip points closer than this (dp) to keep strokes small. */
const MIN_STEP = 2;
/** A tap draws a dot: a line this long. */
const DOT = 0.1;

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

function circleBox(p: number[]): number[] {
  if (p.length < 4) return p;
  const dx = p[2]! - p[0]!;
  const dy = p[3]! - p[1]!;
  const side = Math.max(Math.abs(dx), Math.abs(dy));
  return [p[0]!, p[1]!, p[0]! + (dx < 0 ? -side : side), p[1]! + (dy < 0 ? -side : side)];
}

function shapeBounds(p: number[]) {
  if (p.length < 4) return null;
  return { x: Math.min(p[0]!, p[2]!), y: Math.min(p[1]!, p[3]!), width: Math.abs(p[2]! - p[0]!), height: Math.abs(p[3]! - p[1]!) };
}

interface PenLayerProps {
  imgBox: Box;
  color: string;
  /** Line width in dp on screen. */
  size: number;
  onStroke: (stroke: PaintStroke) => void;
  onEmptyTap?: () => void;
  /** "Radierer" on: the touch path is handed to `onErase` instead, drawn as a see-through grey trail. */
  onErase?: ((path: PaintStroke, aspect: number) => void) | null;
  /** Marker (#278): the line is see-through. */
  opacity?: number;
  /** S6: 'circle' / 'rect' pull a shape from the first touch to the finger instead of a free line. */
  shape?: PenShape;
}

/** "Text → Stift": touches draw a line (or erase); it is handed over normalized to the image. */
export const PenLayer: React.FC<PenLayerProps> = ({ imgBox, color, size, onStroke, onErase = null, opacity = 1, shape = 'free', onEmptyTap }) => {
  const { colors } = useTheme();
  const [live, setLive] = useState<number[]>([]);
  const points = useRef<number[]>([]);
  const moved = useRef(false);
  /** Page position of this layer's corner, taken at touch down (see BrushLayer). */
  const origin = useRef({ x: 0, y: 0 });

  const add = (e: GestureResponderEvent) => {
    const x = e.nativeEvent.pageX - origin.current.x;
    const y = e.nativeEvent.pageY - origin.current.y;
    const p = points.current;
    const n = p.length;
    if (n >= 2 && Math.hypot(x - p[0]!, y - p[1]!) >= Motion.swipeActivate / 2) moved.current = true;
    if (n >= 2 && Math.hypot(x - p[n - 2]!, y - p[n - 1]!) < MIN_STEP) return;
    // A shape only needs where the finger started and where it is now.
    points.current = shape !== 'free' && n >= 2 ? [p[0]!, p[1]!, x, y] : [...p, ...(onErase ? [x, y] : dampPoint(p, x, y))];
    setLive(points.current);
  };

  const finish = () => {
    const p = points.current;
    points.current = [];
    setLive([]);
    if (p.length < 2) return;
    if (!moved.current && !onErase) { onEmptyTap?.(); return; }
    const stroke = strokeFromScreen(shape === 'circle' && !onErase ? circleBox(p) : p, imgBox, size, color);
    if (onErase) onErase(stroke, Math.max(1, imgBox.width) / Math.max(1, imgBox.height));
    else onStroke({ ...stroke, ...(opacity < 1 && { opacity }), ...(shape === 'free' ? { smooth: true } : { shape }) });
  };

  const drawn = shape === 'circle' && !onErase ? circleBox(live) : live;
  const bounds = shapeBounds(drawn);
  const livePts = drawn.length === 2 && onErase ? [...drawn, drawn[0]! + DOT, drawn[1]!] : drawn;

  return (
    <View
      style={StyleSheet.absoluteFill}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        points.current = [];
        moved.current = false;
        origin.current = {
          x: e.nativeEvent.pageX - e.nativeEvent.locationX,
          y: e.nativeEvent.pageY - e.nativeEvent.locationY,
        };
        add(e);
      }}
      onResponderMove={add}
      onResponderRelease={finish}
      onResponderTerminate={() => { points.current = []; setLive([]); }}
      accessibilityLabel={onErase ? 'Radierfläche' : 'Malfläche'}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg style={StyleSheet.absoluteFill}>{bounds && !onErase && shape === "rect" ? <Rect {...bounds} fill="none" stroke={color} strokeWidth={size} strokeOpacity={opacity} strokeLinejoin="miter" /> : bounds && !onErase && shape === "circle" ? <Ellipse cx={bounds.x + bounds.width / 2} cy={bounds.y + bounds.height / 2} rx={bounds.width / 2} ry={bounds.height / 2} fill="none" stroke={color} strokeWidth={size} strokeOpacity={opacity} /> : livePts.length >= 4 ? shape === 'free' && !onErase ? <Path d={smoothPath(livePts)} stroke={color} fill="none" strokeWidth={size} strokeOpacity={opacity} strokeLinecap="round" strokeLinejoin="round" /> : line('live', livePts.join(','), size, onErase ? colors.eraserTrail : color, onErase ? 1 : opacity) : null}</Svg>
      </View>
    </View>
  );
};
