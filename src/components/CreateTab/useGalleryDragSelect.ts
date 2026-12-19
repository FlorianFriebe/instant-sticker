import { useEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import { haptic } from '../../motion';
import { Motion } from '../../theme';
import { dragSelection, edgeStrength, gridIndexAt, type GridGeometry } from './gallerySelection';
import { GRID_EDGE_INSET, TILE_GAP, tileSizeFor } from './galleryLayout';

interface DragSelectOptions {
  /** Ids of the grid in display order. */
  ids: readonly string[];
  /** Current selection, null = not picking. */
  picked: string[] | null;
  /** New selection; an empty one ends picking. */
  onChange: (next: string[]) => void;
  listRef: React.RefObject<{ scrollToOffset: (p: { offset: number; animated?: boolean }) => void } | null>;
  /** Columns of the grid right now (pinch changes them). */
  columns: number;
  /** Grid width (the window). */
  width: number;
}

interface DragState {
  anchor: number;
  base: string[];
  adding: boolean;
  last: number;
  /** Finger position inside the list view. */
  x: number;
  y: number;
}

/**
 * Long press on a gallery tile, then drag over others without lifting the finger:
 * every tile between the first and the current one is marked (or unmarked, when the
 * drag started on a marked tile). Near the top or bottom edge the list scrolls on by itself.
 */
export function useGalleryDragSelect({ ids, picked, onChange, listRef, columns, width }: DragSelectOptions) {
  const [dragging, setDragging] = useState(false);
  const scrollY = useRef(0);
  const viewHeight = useRef(0);
  const gridTop = useRef(0);
  const drag = useRef<DragState | null>(null);
  const frame = useRef<number | null>(null);

  // Latest values for gesture callbacks, which are created once per render.
  const latest = useRef({ ids, picked, onChange, columns, width });
  useEffect(() => {
    latest.current = { ids, picked, onChange, columns, width };
  });

  const geometry = (): GridGeometry => ({
    top: gridTop.current,
    left: GRID_EDGE_INSET,
    pitch: tileSizeFor(latest.current.columns, latest.current.width) + TILE_GAP,
    tileSize: tileSizeFor(latest.current.columns, latest.current.width),
    columns: latest.current.columns,
    count: latest.current.ids.length,
  });

  const indexAt = (x: number, y: number) => gridIndexAt(x, y + scrollY.current, geometry());

  const update = () => {
    const d = drag.current;
    if (!d) return;
    const index = indexAt(d.x, d.y);
    if (index === null || index === d.last) return;
    d.last = index;
    const next = dragSelection(d.base, latest.current.ids, d.anchor, index, d.adding);
    if (next.length !== (latest.current.picked ?? []).length) haptic('tick');
    latest.current.onChange(next);
  };

  const stopScroll = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  };

  // Scroll while the finger rests near an edge: after a short wait, then gently faster the closer it gets.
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
      listRef.current?.scrollToOffset({ offset, animated: false });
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
    // A second finger means a pinch (zoom), never marking.
    maxPointers: 1,
    onActivate: (e) => {
      const index = indexAt(e.x, e.y);
      if (index === null) return;
      const { ids: list, picked: current } = latest.current;
      const base = current ?? [];
      const id = list[index];
      if (id === undefined) return;
      const adding = !base.includes(id);
      drag.current = { anchor: index, base, adding, last: index, x: e.x, y: e.y };
      setDragging(true);
      haptic('dragStart');
      latest.current.onChange(dragSelection(base, list, index, index, adding));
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
    /** Scroll offset, list height and the content y of the first grid row. */
    scrollInfo: () => ({ scrollY: scrollY.current, gridTop: gridTop.current, viewHeight: viewHeight.current }),
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollY.current = e.nativeEvent.contentOffset.y;
    },
    onListLayout: (e: LayoutChangeEvent) => {
      viewHeight.current = e.nativeEvent.layout.height;
    },
    /** Layout of the list header (its padding included): the grid starts right below it. */
    onHeaderLayout: (e: LayoutChangeEvent) => {
      gridTop.current = e.nativeEvent.layout.height;
    },
  };
}
