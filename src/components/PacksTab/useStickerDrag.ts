/**
 * Long press on a sticker of the open pack and drag it (with the other selected ones): over the
 * grid the others glide aside and it lands where it is released (new order in the pack); with
 * "Sortieren" open it can also go onto the "Auf ein Pack ziehen" tray. Hovering at the tray's
 * edge turns its page.
 */
import { useEffect, useRef, useState } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic } from '../../motion';
import type { StickerItemInfo } from '../../types';
import { gridIndexAt, liftedStackUris, type TrayLayout, traySlotAt } from './packMoveMath';
import { gridPlaceAt, moveTo } from './reorderMath';

/** Short hold before a sticker lifts in "Sortieren" mode (fast feel, still allows scrolling). */
const LIFT_MS = 150;
/** Hold at the tray's edge this long to turn its page. */
const PAGE_HOLD_MS = 500;
/** Edge zone (dp) on the left of the tray that turns back a page. */
const EDGE = 16;

interface DragPayload {
  files: string[];
  uris: string[];
}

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
  /** Released over the grid at a new place: the pack's new order (all real stickers). */
  onReorder: (order: string[]) => Promise<void>;
  /** The tray is open ("Sortieren"), so drops on it count. */
  trayOn: boolean;
  pages: number;
}

export function useStickerDrag(a: UseStickerDragArgs) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const layerOriginX = useSharedValue(0);
  const layerOriginY = useSharedValue(0);
  const tileSize = useSharedValue(a.tile);
  useEffect(() => {
    tileSize.set(a.tile);
  }, [a.tile, tileSize]);

  const [drag, setDrag] = useState<DragPayload | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  /** Order shown while dragging (and until the saved order arrives); null = the pack's own. */
  const [preview, setPreview] = useState<string[] | null>(null);
  const previewRef = useRef<string[] | null>(null);
  const gridOrigin = useRef({ x: 0, y: 0 });
  const tray = useRef<TrayLayout | null>(null);
  const gridWidth = useRef(0);
  const pageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const live = useRef(a);
  useEffect(() => {
    live.current = a;
  });
  const dragRef = useRef<DragPayload | null>(null);
  const hoverRef = useRef<number | null>(null);
  const pageRef = useRef(0);
  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  const clearTimer = () => {
    if (pageTimer.current) clearTimeout(pageTimer.current);
    pageTimer.current = null;
  };

  const showOrder = (next: string[] | null) => {
    previewRef.current = next;
    setPreview(next);
  };
  const gridOffsetX = () => {
    const p = live.current;
    const gridW = p.columns * p.tile + (p.columns - 1) * p.gap;
    return Math.max(0, (gridWidth.current - gridW) / 2);
  };

  const lift = (lx: number, ly: number, ax: number, ay: number) => {
    const p = live.current;
    const offsetX = gridOffsetX();
    gridOrigin.current = { x: ax - lx + offsetX, y: ay - ly };
    const idx = gridIndexAt(lx - offsetX, ly, p.columns, p.tile, p.gap);
    const st = idx === null ? undefined : p.stickers[idx - p.leading];
    if (!st) return;
    const files = p.selected.includes(st.fileName) ? p.selected : [st.fileName];
    const uris = liftedStackUris(p.stickers, files, st.fileName);
    haptic('dragStart');
    p.onLift(st);
    dragRef.current = { files, uris };
    setDrag(dragRef.current);
  };

  /** Over the grid: the others glide aside, a tick for every new place. */
  const moveInGrid = (ax: number, ay: number, files: string[]) => {
    const p = live.current;
    const order = p.stickers.map((s) => s.fileName);
    const at = gridPlaceAt(ax - gridOrigin.current.x, ay - gridOrigin.current.y, {
      columns: p.columns,
      tile: p.tile,
      gap: p.gap,
      leading: p.leading,
      count: order.length,
    });
    if (at === null) return;
    const next = moveTo(order, files, at);
    const shown = previewRef.current ?? order;
    if (next.join('/') !== shown.join('/')) {
      haptic('tick');
      showOrder(next);
    }
  };

  const move = (ax: number, ay: number) => {
    const d = dragRef.current;
    if (!d) return;
    const l = live.current.trayOn ? tray.current : null;
    const page = pageRef.current;
    // The tray pages snap, so its scroll is always a whole page.
    const slot = l ? traySlotAt(ax, ay, { ...l, scrollX: page * l.pageWidth }) : null;
    if (slot !== hoverRef.current) {
      if (slot !== null) haptic('tick');
      hoverRef.current = slot;
      setHover(slot);
    }
    const overTray = l != null && ay >= l.top - l.cellHeight;
    if (!overTray) moveInGrid(ax, ay, d.files);
    else if (previewRef.current) showOrder(null);
    if (!l) return;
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
    if (d && h !== null) {
      showOrder(null);
      live.current.onDrop(h, d.files);
      return;
    }
    const next = previewRef.current;
    const order = live.current.stickers.map((s) => s.fileName);
    if (!d || !next || next.join('/') === order.join('/')) {
      showOrder(null);
      return;
    }
    haptic('snap');
    // Keep showing the new order until the pack has reloaded with it.
    void live.current.onReorder(next).finally(() => showOrder(null));
  };

  const gesture = usePanGesture({
    enabled: a.enabled,
    activateAfterLongPress: LIFT_MS,
    onActivate: (e) => {
      'worklet';
      x.set(e.absoluteX);
      y.set(e.absoluteY);
      scheduleOnRN(lift, e.x, e.y, e.absoluteX, e.absoluteY);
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

  const liftedStyle = useAnimatedStyle(() => {
    const half = tileSize.get() / 2;
    return {
      transform: [
        { translateX: x.get() - layerOriginX.get() - half },
        { translateY: y.get() - layerOriginY.get() - half },
      ],
    };
  });

  return {
    gesture,
    drag,
    preview,
    hover,
    page,
    setPage,
    liftedStyle,
    onLayerOrigin: (origin: { x: number; y: number }) => {
      layerOriginX.set(origin.x);
      layerOriginY.set(origin.y);
    },
    onGridWidth: (w: number) => {
      gridWidth.current = w;
    },
    onTrayLayout: (l: TrayLayout) => {
      tray.current = l;
    },
  };
}
