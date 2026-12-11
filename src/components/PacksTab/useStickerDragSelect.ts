/**
 * Long press on a sticker tile, then swipe over other stickers without lifting the finger:
 * every sticker between the first and the current one is selected (or unselected, when the
 * drag started on an already selected sticker). Active outside "Sortieren" mode.
 */
import { useEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import { haptic } from '../../motion';
import { Motion } from '../../theme';
import { dragSelection, edgeStrength } from '../CreateTab/gallerySelection';
import { gridIndexAt } from './packMoveMath';

interface StickerDragSelectOptions {
  /** Active outside "Sortieren" mode; inside "Sortieren", dragging moves stickers instead. */
  enabled: boolean;
  /** File names of the visible real stickers in grid order. */
  fileNames: readonly string[];
  /** Currently selected file names (empty when not selecting). */
  selected: string[];
  /** Updates the selection and enters selection mode. */
  onChange: (next: string[]) => void;
  columns: number;
  tile: number;
  gap: number;
  /** Tiles before the first sticker ("+ Neu"). */
  leading: number;
  listRef: React.RefObject<ScrollViewInstance | null>;
}

interface DragState {
  anchor: number;
  base: string[];
  adding: boolean;
  last: number;
  /** Finger position relative to the grid wrapper. */
  x: number;
  y: number;
  /** Finger Y inside the scroll viewport (for edge auto-scroll). */
  viewportY: number;
}

export function useStickerDragSelect(options: StickerDragSelectOptions) {
  const [dragging, setDragging] = useState(false);
  const scrollY = useRef(0);
  const viewHeight = useRef(0);
  const gridTop = useRef(0);
  const gridWidth = useRef(0);
  const drag = useRef<DragState | null>(null);
  const frame = useRef<number | null>(null);
  const edgeSince = useRef<number | null>(null);
  const lastFrame = useRef<number | null>(null);

  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });

  const stickerIndexAt = (x: number, y: number): number | null => {
    const p = latest.current;
    const gridW = p.columns * p.tile + (p.columns - 1) * p.gap;
    const offsetX = Math.max(0, (gridWidth.current - gridW) / 2);
    const cell = gridIndexAt(x - offsetX, y, p.columns, p.tile, p.gap);
    if (cell === null) return null;
    const idx = cell - p.leading;
    return idx >= 0 && idx < p.fileNames.length ? idx : null;
  };

  const applyAt = (x: number, y: number) => {
    const d = drag.current;
    if (!d) return;
    const index = stickerIndexAt(x, y);
    if (index === null || index === d.last) return;
    d.last = index;
    const next = dragSelection(d.base, latest.current.fileNames, d.anchor, index, d.adding, Infinity);
    if (next.length !== latest.current.selected.length) haptic('tick');
    latest.current.onChange(next);
  };

  const stopScroll = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  };

  const autoScroll = (now: number) => {
    const d = drag.current;
    if (!d) return stopScroll();
    const dt = lastFrame.current === null ? 0 : Math.min(50, now - lastFrame.current);
    lastFrame.current = now;
    const strength = edgeStrength(d.viewportY, viewHeight.current, Motion.dragSelectEdge);
    if (strength === 0) edgeSince.current = null;
    else if (edgeSince.current === null) edgeSince.current = now;
    if (strength !== 0 && edgeSince.current !== null && now - edgeSince.current >= Motion.dragSelectScrollDelayMs) {
      const step = Math.sign(strength) * strength * strength * Motion.dragSelectScrollMax * (dt / 1000);
      const nextScroll = Math.max(0, scrollY.current + step);
      const delta = nextScroll - scrollY.current;
      if (delta !== 0) {
        latest.current.listRef.current?.scrollTo({ y: nextScroll, animated: false });
        scrollY.current = nextScroll;
        d.y += delta;
        applyAt(d.x, d.y);
      }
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
    enabled: options.enabled,
    runOnJS: true,
    activateAfterLongPress: Motion.dragSelectHoldMs,
    maxPointers: 1,
    onActivate: (e) => {
      const index = stickerIndexAt(e.x, e.y);
      if (index === null) return;
      const { fileNames, selected, onChange } = latest.current;
      const file = fileNames[index];
      if (!file) return;
      const adding = !selected.includes(file);
      drag.current = {
        anchor: index,
        base: selected,
        adding,
        last: index,
        x: e.x,
        y: e.y,
        viewportY: gridTop.current + e.y - scrollY.current,
      };
      setDragging(true);
      haptic('dragStart');
      onChange(dragSelection(selected, fileNames, index, index, adding, Infinity));
      frame.current = requestAnimationFrame(autoScroll);
    },
    onUpdate: (e) => {
      const d = drag.current;
      if (!d) return;
      d.x = e.x;
      d.y = e.y;
      d.viewportY = gridTop.current + e.y - scrollY.current;
      applyAt(e.x, e.y);
    },
    onFinalize: end,
  });

  return {
    gesture,
    dragging,
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollY.current = e.nativeEvent.contentOffset.y;
    },
    onViewportLayout: (e: LayoutChangeEvent) => {
      viewHeight.current = e.nativeEvent.layout.height;
    },
    onGridLayout: (e: LayoutChangeEvent) => {
      gridTop.current = e.nativeEvent.layout.y;
      gridWidth.current = e.nativeEvent.layout.width;
    },
  };
}
