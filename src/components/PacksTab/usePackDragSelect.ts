import { useEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import { haptic } from '../../motion';
import { Motion } from '../../theme';
import { dragSelection, edgeStrength } from '../CreateTab/gallerySelection';
import { type RowLayout, rowIndexAt } from './packSelection';

interface PackDragSelectOptions {
  /** Pack ids in list order. */
  ids: readonly string[];
  /** Current selection (empty = not selecting). */
  selected: string[];
  /** New selection; an empty one ends selecting. */
  onChange: (next: string[]) => void;
  listRef: React.RefObject<ScrollViewInstance | null>;
}

interface DragState {
  anchor: number;
  base: string[];
  adding: boolean;
  last: number;
  /** Finger height inside the list view. */
  y: number;
}

/**
 * Long press on a pack card starts selecting it; dragging on over other cards without
 * lifting the finger selects every pack between the first and the current one (or
 * unselects them, when the drag started on a selected pack). Near the top or bottom
 * edge the list scrolls on by itself, like the gallery.
 */
export function usePackDragSelect({ ids, selected, onChange, listRef }: PackDragSelectOptions) {
  const [dragging, setDragging] = useState(false);
  const scrollY = useRef(0);
  const viewHeight = useRef(0);
  const rows = useRef(new Map<string, RowLayout>());
  const drag = useRef<DragState | null>(null);
  const frame = useRef<number | null>(null);

  const latest = useRef({ ids, selected, onChange });
  useEffect(() => {
    latest.current = { ids, selected, onChange };
  });

  const indexAt = (y: number) => {
    const list = latest.current.ids.map((id) => rows.current.get(id) ?? { y: -1e9, height: 0 });
    return rowIndexAt(y + scrollY.current, list);
  };

  const update = () => {
    const d = drag.current;
    if (!d) return;
    const index = indexAt(d.y);
    if (index === null || index === d.last) return;
    d.last = index;
    const next = dragSelection(d.base, latest.current.ids, d.anchor, index, d.adding, Infinity);
    if (next.length !== latest.current.selected.length) haptic('tick');
    latest.current.onChange(next);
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
    const strength = edgeStrength(d.y, viewHeight.current, Motion.dragSelectEdge);
    if (strength === 0) edgeSince.current = null;
    else if (edgeSince.current === null) edgeSince.current = now;
    if (strength !== 0 && edgeSince.current !== null && now - edgeSince.current >= Motion.dragSelectScrollDelayMs) {
      const step = Math.sign(strength) * strength * strength * Motion.dragSelectScrollMax * (dt / 1000);
      const offset = Math.max(0, scrollY.current + step);
      listRef.current?.scrollTo({ y: offset, animated: false });
      scrollY.current = offset;
      update();
    }
    frame.current = requestAnimationFrame(autoScroll);
  };

  useEffect(() => stopScroll, []);

  const end = () => {
    drag.current = null;
    edgeSince.current = null;
    lastFrame.current = null;
    stopScroll();
    setDragging(false);
  };

  const gesture = usePanGesture({
    runOnJS: true,
    activateAfterLongPress: Motion.dragSelectHoldMs,
    onActivate: (e) => {
      const index = indexAt(e.y);
      const { ids: list, selected: base } = latest.current;
      const id = index === null ? undefined : list[index];
      if (index === null || id === undefined) return;
      const adding = !base.includes(id);
      drag.current = { anchor: index, base, adding, last: index, y: e.y };
      setDragging(true);
      haptic('dragStart');
      latest.current.onChange(dragSelection(base, list, index, index, adding, Infinity));
      frame.current = requestAnimationFrame(autoScroll);
    },
    onUpdate: (e) => {
      const d = drag.current;
      if (!d) return;
      d.y = e.y;
      update();
    },
    onFinalize: end,
  });

  return {
    gesture,
    dragging,
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollY.current = e.nativeEvent.contentOffset.y;
    },
    onListLayout: (e: LayoutChangeEvent) => {
      viewHeight.current = e.nativeEvent.layout.height;
    },
    /** Layout of one card's wrapper inside the list content. */
    onRowLayout: (id: string, e: LayoutChangeEvent) => {
      const { y, height } = e.nativeEvent.layout;
      rows.current.set(id, { y, height });
    },
  };
}
