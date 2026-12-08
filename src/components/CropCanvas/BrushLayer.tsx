import React, { useRef, useState } from 'react';
import { type GestureResponderEvent, StyleSheet, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { Colors } from '../../theme';
import type { BrushStroke } from '../../types';
import type { Box } from './cropMath';

interface BrushLayerProps {
  imgBox: Box;
  /** Brush diameter on screen (dp). */
  brushSize: number;
  erase: boolean;
  /** Finished strokes not yet baked into the cut-out PNG. */
  pendingStrokes: BrushStroke[];
  onStroke: (stroke: BrushStroke) => void;
}

/** Skip points closer than this (dp) to keep strokes small. */
const MIN_STEP = 2;

/** Full-canvas brush for "Behalten"/"Entfernen"; strokes are sent normalized to the image. */
export const BrushLayer: React.FC<BrushLayerProps> = ({
  imgBox,
  brushSize,
  erase,
  pendingStrokes,
  onStroke,
}) => {
  const [live, setLive] = useState<number[]>([]);
  const points = useRef<number[]>([]);
  /** Page position of this layer's corner, taken when the finger lands. */
  const origin = useRef({ x: 0, y: 0 });
  const longSide = Math.max(1, imgBox.width, imgBox.height);

  // locationX/Y are relative to whatever view is under the finger right now, so they jump
  // when the finger crosses another view mid-stroke. Page coordinates minus the layer's
  // corner (fixed at touch down) stay in one space for the whole stroke.
  const add = (e: GestureResponderEvent) => {
    const x = e.nativeEvent.pageX - origin.current.x;
    const y = e.nativeEvent.pageY - origin.current.y;
    const p = points.current;
    const n = p.length;
    if (n >= 2 && Math.hypot(x - p[n - 2]!, y - p[n - 1]!) < MIN_STEP) return;
    points.current = [...p, x, y];
    setLive(points.current);
  };

  const finish = () => {
    const p = points.current;
    points.current = [];
    setLive([]);
    if (p.length < 2) return;
    const norm = p.map((v, i) =>
      i % 2 === 0 ? (v - imgBox.left) / Math.max(1, imgBox.width) : (v - imgBox.top) / Math.max(1, imgBox.height)
    );
    onStroke({ erase, radius: brushSize / 2 / longSide, points: norm });
  };

  const toScreen = (s: BrushStroke) =>
    s.points
      .map((v, i) => (i % 2 === 0 ? imgBox.left + v * imgBox.width : imgBox.top + v * imgBox.height))
      .join(',');

  const line = (key: string, pts: string, width: number, isErase: boolean) => (
    <Polyline
      key={key}
      points={pts}
      fill="none"
      stroke={isErase ? Colors.brushErase : Colors.brushKeep}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );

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
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg style={StyleSheet.absoluteFill}>
        {pendingStrokes.map((s, i) =>
          line(`p${i}`, toScreen(s), s.radius * 2 * longSide, s.erase)
        )}
        {live.length >= 2
          ? line(
              'live',
              live.length === 2 ? `${live[0]},${live[1]} ${live[0]! + 0.1},${live[1]}` : live.join(','),
              brushSize,
              erase
            )
          : null}
        </Svg>
      </View>
    </View>
  );
};
