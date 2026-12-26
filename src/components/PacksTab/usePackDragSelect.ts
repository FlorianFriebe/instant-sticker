import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import { haptic } from '../../motion';
import { Motion } from '../../theme';
import { dragSelection, edgeStrength } from '../CreateTab/gallerySelection';
import { type PackCardBounds, packIndexAt } from './packSelection';

interface PackDragSelectOptions {
  active: boolean;
  /** Pack ids in list order. */
  ids: readonly string[];
  /** Current selection (empty = not selecting). */
  selected: string[];
  /** New selection; an empty one ends selecting. */
  onChange: (next: string[]) => void;
  listRef: React.RefObject<ScrollViewInstance | null>;
  /** Part of the list that lies under the header (dp). */
  coveredTop?: number;
}

interface DragState {
  anchorId: string;
  base: string[];
  adding: boolean;
  lastId: string;
  /** Finger position inside the list viewport. */
  x: number;
  y: number;
}

/**
 * Long press on a pack card starts selecting it; dragging on over other cards without
 * lifting the finger selects every pack between the first and the current one (or
 * unselects them, when the drag started on a selected pack). Near the top or bottom
 * edge the list scrolls on by itself, like the gallery.
 */
export function usePackDragSelect({ active, ids, selected, onChange, listRef, coveredTop = 0 }: PackDragSelectOptions) {
  const [dragging, setDragging] = useState(false);
  const scrollY = useRef(0);
  const actionPressed = useRef(false);
  const viewWidth = useRef(0);
  const viewHeight = useRef(0);
  const contentHeight = useRef(0);
  const cards = useRef(new Map<string, PackCardBounds>());
  const drag = useRef<DragState | null>(null);
  const frame = useRef<number | null>(null);

  const latest = useRef({ ids, selected, onChange });
  useEffect(() => {
    latest.current = { ids, selected, onChange };
    const present = new Set(ids);
    for (const id of cards.current.keys()) {
      if (!present.has(id)) cards.current.delete(id);
    }
    if (ids.length === 0) scrollY.current = 0;
  });

  const indexAt = (x: number, y: number) => {
    // Clip in viewport coordinates before converting to scroll content coordinates.
    if (x < 0 || x >= viewWidth.current || y < coveredTop || y >= viewHeight.current) return null;
    return packIndexAt(x, y + scrollY.current, latest.current.ids, cards.current);
  };

  const update = () => {
    const d = drag.current;
    if (!d) return;
    const { ids: order, selected: current, onChange: change } = latest.current;
    const index = indexAt(d.x, d.y);
    const id = index === null ? undefined : order[index];
    const anchor = order.indexOf(d.anchorId);
    if (index === null || id === undefined || id === d.lastId || anchor < 0) return;
    d.lastId = id;
    const next = dragSelection(d.base, order, anchor, index, d.adding, Infinity);
    if (next.length !== current.length) haptic('tick');
    change(next);
  };

  const stopScroll = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  };

  const edgeSince = useRef<number | null>(null);
  const lastFrame = useRef<number | null>(null);
  const autoScroll = (now: number) => {
    const d = drag.current;
    if (!d) return stopScroll();
    const dt = lastFrame.current === null ? 0 : Math.min(50, now - lastFrame.current);
    lastFrame.current = now;
    const strength = edgeStrength(d.y - coveredTop, viewHeight.current - coveredTop, Motion.dragSelectEdge);
    if (strength === 0) edgeSince.current = null;
    else if (edgeSince.current === null) edgeSince.current = now;
    if (strength !== 0 && edgeSince.current !== null && now - edgeSince.current >= Motion.dragSelectScrollDelayMs) {
      const step = Math.sign(strength) * strength * strength * Motion.dragSelectScrollMax * (dt / 1000);
      const maxOffset = Math.max(0, contentHeight.current - viewHeight.current);
      const offset = Math.min(maxOffset, Math.max(0, scrollY.current + step));
      if (offset !== scrollY.current) {
        listRef.current?.scrollTo({ y: offset, animated: false });
        scrollY.current = offset;
        update();
      }
    }
    frame.current = requestAnimationFrame(autoScroll);
  };

  useEffect(() => stopScroll, []);

  const end = useCallback(() => {
    drag.current = null;
    edgeSince.current = null;
    lastFrame.current = null;
    stopScroll();
    setDragging(false);
  }, []);

  useLayoutEffect(() => {
    if (drag.current && (!active || !ids.includes(drag.current.anchorId))) end();
  }, [active, ids, end]);

  const gesture = usePanGesture({
    enabled: active,
    runOnJS: true,
    activateAfterLongPress: Motion.dragSelectHoldMs,
    maxPointers: 1,
    onActivate: (e) => {
      if (actionPressed.current) return;
      const index = indexAt(e.x, e.y);
      const { ids: list, selected: base } = latest.current;
      const id = index === null ? undefined : list[index];
      if (index === null || id === undefined) return;
      const adding = !base.includes(id);
      drag.current = { anchorId: id, base, adding, lastId: id, x: e.x, y: e.y };
      setDragging(true);
      haptic('dragStart');
      latest.current.onChange(dragSelection(base, list, index, index, adding, Infinity));
      frame.current = requestAnimationFrame(autoScroll);
    },
    onUpdate: (e) => {
      const d = drag.current;
      if (!d) return;
      d.x = e.x;
      d.y = e.y;
      update();
    },
    onFinalize: end,
  });

  return {
    gesture,
    dragging,
    onTouchCapture: () => {
      actionPressed.current = false;
      return false;
    },
    onActionPressIn: () => {
      actionPressed.current = true;
    },
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollY.current = e.nativeEvent.contentOffset.y;
    },
    onListLayout: (e: LayoutChangeEvent) => {
      const { width, height } = e.nativeEvent.layout;
      if (drag.current && (width !== viewWidth.current || height !== viewHeight.current)) end();
      viewWidth.current = width;
      viewHeight.current = height;
    },
    onContentSizeChange: (_width: number, height: number) => {
      contentHeight.current = height;
    },
    /** Each card's wrapper is a direct child of the scroll content. */
    onCardLayout: (id: string, e: LayoutChangeEvent) => {
      cards.current.set(id, e.nativeEvent.layout);
    },
  };
}
