/** Shows the crop loupe on the second touch of a handle double tap. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSharedValue } from 'react-native-reanimated';
import { haptic } from '../../motion';
import type { DragMode } from './cropMath';
import { isCropHandle } from './cropMagnetMath';
import { isLoupeDoubleTap, type LoupePoint, type LoupeTap } from './loupeMath';

export function useCropLoupeGesture(enabled: boolean) {
  const [state, setState] = useState({ visible: false, session: 0 });
  const point = useSharedValue<LoupePoint>({ x: 0, y: 0 });
  const lastTap = useRef<LoupeTap | null>(null);
  const drag = useRef<{ page: LoupePoint; local: LoupePoint } | null>(null);
  const showing = useRef(false);

  const cancel = useCallback(() => {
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
    const previous = lastTap.current;
    lastTap.current = null;
    if (!isLoupeDoubleTap(previous, mode, local, Date.now())) return;
    drag.current = { page, local };
    point.set(local);
    showing.current = true;
    haptic('dragStart');
    setState((current) => ({ visible: true, session: current.session + 1 }));
  };
  const move = (page: LoupePoint) => {
    const start = drag.current;
    if (!start) return;
    const dx = page.x - start.page.x;
    const dy = page.y - start.page.y;
    point.set({ x: start.local.x + dx, y: start.local.y + dy });
  };
  const end = (mode: DragMode, tap: LoupePoint | null) => {
    if (!enabled || showing.current || !tap || !isCropHandle(mode)) {
      cancel();
      return;
    }
    lastTap.current = { mode, point: tap, at: Date.now() };
  };
  return { ...state, visible: state.visible && enabled, point, begin, move, end, cancel };
}
