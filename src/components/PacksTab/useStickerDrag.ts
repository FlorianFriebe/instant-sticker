/**
 * Long press on a sticker of the open pack and drag it (with the other selected ones) onto the
 * "Auf ein Pack ziehen" tray. Released over a pack it moves there; released elsewhere the
 * sticker is simply selected. Hovering at the tray's edge turns its page.
 */
import { useEffect, useRef, useState } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic } from '../../motion';
import type { StickerItemInfo } from '../../types';
import { gridIndexAt, type TrayLayout, traySlotAt } from './packMoveMath';

/** Press this long before a sticker lifts. */
const LIFT_MS = 350;
/** Hold at the tray's edge this long to turn its page. */
const PAGE_HOLD_MS = 500;
/** Edge zone (dp) on the left of the tray that turns back a page. */
const EDGE = 16;
export const GHOST = 72;

interface UseStickerDragArgs {
  enabled: boolean;
  stickers: StickerItemInfo[];
  columns: number;
  tile: number;
  gap: number;
  /** Tiles before the first sticker ("+ Neu"). */
  leading: number;
  selected: string[];
  /** The sticker lifted: select it (enters the action mode). */
  onLift: (sticker: StickerItemInfo) => void;
  /** Dropped on tray slot `slot` (0 = "+ Neu"). */
  onDrop: (slot: number, files: string[]) => void;
  pages: number;
}

export function useStickerDrag(a: UseStickerDragArgs) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const [drag, setDrag] = useState<{ files: string[]; uri: string } | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const tray = useRef<TrayLayout | null>(null);
  const gridWidth = useRef(0);
  const pageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const live = useRef(a);
  useEffect(() => {
    live.current = a;
  });
  const dragRef = useRef<{ files: string[]; uri: string } | null>(null);
  const hoverRef = useRef<number | null>(null);
  const pageRef = useRef(0);
  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  const clearTimer = () => {
    if (pageTimer.current) clearTimeout(pageTimer.current);
    pageTimer.current = null;
  };

  const lift = (lx: number, ly: number) => {
    const p = live.current;
    const gridW = p.columns * p.tile + (p.columns - 1) * p.gap;
    const offsetX = Math.max(0, (gridWidth.current - gridW) / 2);
    const idx = gridIndexAt(lx - offsetX, ly, p.columns, p.tile, p.gap);
    const st = idx === null ? undefined : p.stickers[idx - p.leading];
    if (!st) return;
    const files = p.selected.includes(st.fileName) ? p.selected : [st.fileName];
    haptic('dragStart');
    p.onLift(st);
    dragRef.current = { files, uri: `${st.fileUri}?v=${st.createdAt}` };
    setDrag(dragRef.current);
  };

  const move = (ax: number, ay: number) => {
    const l = tray.current;
    if (!l || !dragRef.current) return;
    const page = pageRef.current;
    // The tray pages snap, so its scroll is always a whole page.
    const slot = traySlotAt(ax, ay, { ...l, scrollX: page * l.pageWidth });
    if (slot !== hoverRef.current) {
      if (slot !== null) haptic('tick');
      hoverRef.current = slot;
      setHover(slot);
    }
    const inTray = ay >= l.top && ay <= l.top + l.rows * l.cellHeight;
    const right = inTray && ax > l.left + l.cols * l.cellWidth;
    const left = inTray && ax < l.left + EDGE;
    if ((right && page < live.current.pages - 1) || (left && page > 0)) {
      if (!pageTimer.current)
        pageTimer.current = setTimeout(() => {
          pageTimer.current = null;
          setPage((p) => p + (right ? 1 : -1));
        }, PAGE_HOLD_MS);
    } else clearTimer();
  };

  const end = () => {
    clearTimer();
    const d = dragRef.current;
    const h = hoverRef.current;
    dragRef.current = null;
    hoverRef.current = null;
    setDrag(null);
    setHover(null);
    if (d && h !== null) live.current.onDrop(h, d.files);
  };

  const gesture = usePanGesture({
    enabled: a.enabled,
    activateAfterLongPress: LIFT_MS,
    onActivate: (e) => {
      'worklet';
      x.set(e.absoluteX);
      y.set(e.absoluteY);
      scheduleOnRN(lift, e.x, e.y);
    },
    onUpdate: (e) => {
      'worklet';
      x.set(e.absoluteX);
      y.set(e.absoluteY);
      scheduleOnRN(move, e.absoluteX, e.absoluteY);
    },
    onFinalize: () => {
      'worklet';
      scheduleOnRN(end);
    },
  });

  const ghostStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() - GHOST / 2 }, { translateY: y.get() - GHOST / 2 }, { rotate: '-4deg' }],
  }));

  return {
    gesture,
    drag,
    hover,
    page,
    setPage,
    ghostStyle,
    onGridWidth: (w: number) => {
      gridWidth.current = w;
    },
    onTrayLayout: (l: TrayLayout) => {
      tray.current = l;
    },
  };
}
