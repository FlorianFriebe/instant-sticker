/** Interactive image-space line with two draggable endpoints for the horizon tool. */
import { useRef } from 'react';
import { View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { Colors } from '../../theme';
import { haptic } from '../../motion';
import type { HorizonPoint } from '../EditorScreen/crop/horizonMath';
import type { Box } from './cropMath';

interface HorizonLayerProps {
  box: Box;
  points: HorizonPoint[];
  onChange: (points: HorizonPoint[]) => void;
  onCommit: (points: HorizonPoint[]) => void;
  disabled: boolean;
}

const HANDLE = 8;
export function HorizonLayer({ box, points, onChange, onCommit, disabled }: HorizonLayerProps) {
  const drag = useRef<{ index: number; points: HorizonPoint[]; x: number; y: number; start: HorizonPoint } | null>(null);
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const down = (e: GestureResponderEvent) => {
    const { locationX, locationY, pageX, pageY } = e.nativeEvent;
    const point = { x: clamp(locationX / box.width), y: clamp(locationY / box.height) };
    const distances = points.map((p) => Math.hypot((p.x - point.x) * box.width, (p.y - point.y) * box.height));
    const nearest = distances.indexOf(Math.min(...distances));
    const index = points.length < 2 && (nearest < 0 || distances[nearest]! > HANDLE * 3) ? points.length : nearest;
    const next = [...points];
    next[index] = point;
    drag.current = { index, points: next, x: pageX, y: pageY, start: point };
    if (index >= points.length) haptic('tick');
    onChange(next);
  };
  const move = (e: GestureResponderEvent) => {
    const state = drag.current;
    if (!state) return;
    const next = [...state.points];
    next[state.index] = { x: clamp(state.start.x + (e.nativeEvent.pageX - state.x) / box.width), y: clamp(state.start.y + (e.nativeEvent.pageY - state.y) / box.height) };
    state.points = next;
    onChange(next);
  };
  const finish = () => { if (drag.current) onCommit(drag.current.points); drag.current = null; };
  return (
    <View style={{ position: 'absolute', left: box.left, top: box.top, width: box.width, height: box.height }}
      onStartShouldSetResponder={() => !disabled} onResponderGrant={down} onResponderMove={move}
      onResponderRelease={finish} onResponderTerminate={() => { drag.current = null; }}>
      <Svg pointerEvents="none" width={box.width} height={box.height}>
        {points.length === 2 && <Line x1={points[0]!.x * box.width} y1={points[0]!.y * box.height} x2={points[1]!.x * box.width}
          y2={points[1]!.y * box.height} stroke={Colors.white} strokeWidth={2} strokeDasharray={[5, 5]} />}
        {points.map((p, i) => <Circle key={i} cx={p.x * box.width} cy={p.y * box.height} r={HANDLE} fill={Colors.white} stroke={Colors.canvasBg} strokeWidth={2} />)}
      </Svg>
    </View>
  );
}
