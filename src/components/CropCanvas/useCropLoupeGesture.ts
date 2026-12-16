/** Arms the crop loupe after a handle double tap and tracks the next drag. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSharedValue } from 'react-native-reanimated';
import { Motion } from '../../theme';
import type { DragMode } from './cropMath';
import { isCropHandle } from './cropMagnetMath';
import type { LoupePoint } from './loupeMath';

export function useCropLoupeGesture(enabled: boolean) {
  const [state, setState] = useState({ visible: false, session: 0 });
  const point = useSharedValue<LoupePoint>({ x: 0, y: 0 });
  const lastTap = useRef<{ mode: DragMode; point: LoupePoint; at: number } | null>(null);
  const armed = useRef<DragMode | null>(null);
  const drag = useRef<{ page: LoupePoint; local: LoupePoint } | null>(null);
  const showing = useRef(false);

  const cancel = useCallback(() => {
    armed.current = null;
    lastTap.current = null;
    drag.current = null;
    showing.current = false;
    setState((current) => current.visible ? { ...current, visible: false } : current);
  }, []);
  useEffect(() => {
    if (enabled) return;
    const frame = requestAnimationFrame(cancel);
    return () => cancelAnimationFrame(frame);
  }, [enabled, cancel]);

  const begin = (mode: DragMode, page: LoupePoint, local: LoupePoint) => {
    if (!enabled || !isCropHandle(mode)) {
      cancel();
      return;
    }
    if (armed.current && mode !== armed.current) armed.current = null;
    drag.current = armed.current === mode ? { page, local } : null;
  };
  const move = (page: LoupePoint) => {
    const start = drag.current;
    if (!start) return;
    const dx = page.x - start.page.x;
    const dy = page.y - start.page.y;
    if (!showing.current && Math.hypot(dx, dy) < Motion.cropLoupeDragDistance) return;
    point.set({ x: start.local.x + dx, y: start.local.y + dy });
    if (!showing.current) {
      showing.current = true;
      armed.current = null;
      setState((current) => ({ visible: true, session: current.session + 1 }));
    }
  };
  const end = (mode: DragMode, tap: LoupePoint | null) => {
    if (!enabled || showing.current || !tap || !isCropHandle(mode)) {
      cancel();
      return;
    }
    drag.current = null;
    const previous = lastTap.current;
    const now = Date.now();
    if (previous?.mode === mode && now - previous.at <= Motion.doubleTapMs
      && Math.hypot(tap.x - previous.point.x, tap.y - previous.point.y) <= Motion.cropLoupeTapDistance) {
      armed.current = mode;
      lastTap.current = null;
    } else {
      lastTap.current = { mode, point: tap, at: now };
    }
  };
  return { ...state, visible: state.visible && enabled, point, begin, move, end, cancel };
}
