/** Interactive image-space horizon line, with endpoint and whole-line dragging. */
import { Fragment as ReactFragment, useRef, useState } from 'react';
import { View, type GestureResponderEvent } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { Colors, HandleSize } from '../../theme';
import { useTheme } from '../../ThemeContext';
import { haptic } from '../../motion';
import { horizonHit, validHorizon, type HorizonPoint } from '../EditorScreen/crop/horizonMath';
import type { Box } from './cropMath';

interface HorizonLayerProps {
  box: Box;
  points: HorizonPoint[];
  onCommit: (points: HorizonPoint[]) => void;
  disabled: boolean;
  pinch: {
    onResponderGrant: (event: GestureResponderEvent) => void;
    onResponderMove: (event: GestureResponderEvent) => void;
    onResponderRelease: () => void;
    onResponderTerminate: () => void;
  };
}

export function HorizonLayer({ box, points, onCommit, disabled, pinch }: HorizonLayerProps) {
  const { colors } = useTheme();
  const drag = useRef<{ mode: ReturnType<typeof horizonHit>; initial: HorizonPoint[]; latest: HorizonPoint[]; x: number; y: number } | null>(null);
  const pinching = useRef(false);
  const [draft, setDraft] = useState<HorizonPoint[] | null>(null);
  const [active, setActive] = useState<'start' | 'end' | 'line' | 'new' | null>(null);
  const pad = HandleSize.target / 2;
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const down = (e: GestureResponderEvent) => {
    if (e.nativeEvent.touches.length >= 2) {
      pinching.current = true;
      pinch.onResponderGrant(e);
      return;
    }
    const { locationX, locationY, pageX, pageY } = e.nativeEvent;
    const point = { x: clamp((locationX - pad) / box.width), y: clamp((locationY - pad) / box.height) };
    const mode = horizonHit(points, point, box.width, box.height, HandleSize.target, HandleSize.horizonLineTarget);
    const initial = mode === 'new' ? [point, point] : points;
    drag.current = { mode, initial, latest: initial, x: pageX, y: pageY };
    setActive(mode);
    haptic('dragStart');
    setDraft(initial);
  };
  const cancel = () => {
    setDraft(null);
    drag.current = null;
    setActive(null);
  };
  const move = (e: GestureResponderEvent) => {
    if (e.nativeEvent.touches.length >= 2 && !pinching.current) {
      cancel();
      pinching.current = true;
      pinch.onResponderGrant(e);
    }
    if (pinching.current) { pinch.onResponderMove(e); return; }
    const state = drag.current;
    if (!state) return;
    const dx = (e.nativeEvent.pageX - state.x) / box.width;
    const dy = (e.nativeEvent.pageY - state.y) / box.height;
    const [a, b] = state.initial;
    if (!a || !b) return;
    const moved = (p: HorizonPoint) => ({ x: clamp(p.x + dx), y: clamp(p.y + dy) });
    const boundedX = Math.max(-Math.min(a.x, b.x), Math.min(1 - Math.max(a.x, b.x), dx));
    const boundedY = Math.max(-Math.min(a.y, b.y), Math.min(1 - Math.max(a.y, b.y), dy));
    const next = state.mode === 'line'
      ? [a, b].map((p) => ({ x: p.x + boundedX, y: p.y + boundedY }))
      : state.mode === 'start' ? [moved(a), b] : [a, moved(b)];
    state.latest = next;
    setDraft(next);
  };
  const finish = () => {
    if (pinching.current) { pinching.current = false; pinch.onResponderRelease(); return; }
    const state = drag.current;
    if (!state) return;
    if (validHorizon(state.latest, box.width, box.height, HandleSize.horizonLength)) onCommit(state.latest);
    setDraft(null);
    drag.current = null;
    setActive(null);
  };
  const shown = draft ?? points;
  const [a, b] = shown;
  const dx = a && b ? (b.x - a.x) * box.width : 0;
  const dy = a && b ? (b.y - a.y) * box.height : 0;
  const length = Math.hypot(dx, dy) || 1;
  const px = -dy / length * HandleSize.horizonLength / 2;
  const py = dx / length * HandleSize.horizonLength / 2;
  const stroke = (x1: number, y1: number, x2: number, y2: number, width: number, color: string) =>
    <Line {...{ x1, y1, x2, y2 }} stroke={color} strokeWidth={width} strokeLinecap="round" />;
  return (
    <View style={{ position: 'absolute', left: box.left - pad, top: box.top - pad, width: box.width + 2 * pad, height: box.height + 2 * pad }}
      onStartShouldSetResponder={() => !disabled} onResponderGrant={down} onResponderMove={move}
      onResponderRelease={finish} onResponderTerminate={() => { cancel(); if (pinching.current) pinch.onResponderTerminate(); pinching.current = false; }}>
      <Svg pointerEvents="none" width={box.width + 2 * pad} height={box.height + 2 * pad} viewBox={`${-pad} ${-pad} ${box.width + 2 * pad} ${box.height + 2 * pad}`}>
        {a && b && <>
          {stroke(a.x * box.width, a.y * box.height, b.x * box.width, b.y * box.height, HandleSize.horizonShadow, Colors.overlay)}
          {stroke(a.x * box.width, a.y * box.height, b.x * box.width, b.y * box.height, HandleSize.horizonStroke, Colors.white)}
          {shown.map((p, i) => {
            const x = p.x * box.width, y = p.y * box.height;
            return <ReactFragment key={i}>
              {stroke(x-px,y-py,x+px,y+py,HandleSize.horizonThickness + HandleSize.horizonShadow, active === (i === 0 ? 'start' : 'end') ? colors.accentOnMedia : Colors.overlay)}
              {stroke(x-px,y-py,x+px,y+py,HandleSize.horizonThickness,Colors.white)}
            </ReactFragment>;
          })}
        </>}
      </Svg>
    </View>
  );
}
