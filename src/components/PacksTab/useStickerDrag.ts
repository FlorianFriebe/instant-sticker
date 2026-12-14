/**
 * Long press on a sticker of the open pack and drag it (with the other selected ones): over the
 * grid the others glide aside and it lands where it is released (new order in the pack); with
 * "Sortieren" open it can also go onto the "Auf ein Pack ziehen" tray. Hovering at the tray's
 * edge turns its page.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic } from '../../motion';
import { Motion } from '../../theme';
import type { StickerItemInfo } from '../../types';
import { gridIndexAt, liftedStackUris, type TrayLayout, traySlotAt } from './packMoveMath';
import { gridPlaceAt, moveTo } from './reorderMath';

/** Short hold before a sticker lifts in "Sortieren" mode (fast feel, still allows scrolling). */
const LIFT_MS = 150;
/** Hold at the tray's edge this long to turn its page. */
const PAGE_HOLD_MS = 500;
/** Edge zone (dp) on the left of the tray that turns back a page. */
const EDGE = 16;
const NO_SLOT = -2;
const NO_PLACE = -1;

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
  /** Re-measures the drag container's window origin right as a drag begins. */
  onMeasureOrigin?: () => void;
}

export function useStickerDrag(a: UseStickerDragArgs) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const grabDx = useSharedValue(0);
  const grabDy = useSharedValue(0);
  const liftScale = useSharedValue(1);
  const activeSV = useSharedValue(false);
  const layerOriginX = useSharedValue(0);
  const layerOriginY = useSharedValue(0);
  const gridOriginX = useSharedValue(0);
  const gridOriginY = useSharedValue(0);
  const tileSize = useSharedValue(a.tile);
  const columnsSV = useSharedValue(a.columns);
  const gapSV = useSharedValue(a.gap);
  const leadingSV = useSharedValue(a.leading);
  const countSV = useSharedValue(a.stickers.length);
  const trayOnSV = useSharedValue(a.trayOn);
  const traySV = useSharedValue<TrayLayout | null>(null);
  const pageSV = useSharedValue(0);
  const lastSlotSV = useSharedValue(NO_SLOT);
  const lastPlaceSV = useSharedValue(NO_PLACE);
  const lastEdgeSV = useSharedValue(0);

  const [drag, setDrag] = useState<DragPayload | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  /** Order shown while dragging (and until the saved order arrives); null = the pack's own. */
  const [preview, setPreview] = useState<string[] | null>(null);
  const previewRef = useRef<string[] | null>(null);
  const gridWidth = useRef(0);
  const pageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const live = useRef(a);
  useEffect(() => {
    live.current = a;
    tileSize.set(a.tile);
    columnsSV.set(a.columns);
    gapSV.set(a.gap);
    leadingSV.set(a.leading);
    countSV.set(a.stickers.length);
    trayOnSV.set(a.trayOn);
  });
  const dragRef = useRef<DragPayload | null>(null);
  const hoverRef = useRef<number | null>(null);
  const pageRef = useRef(0);
  useEffect(() => {
    pageRef.current = page;
    pageSV.set(page);
  }, [page, pageSV]);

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
    p.onMeasureOrigin?.();
    const offsetX = gridOffsetX();
    const gx = ax - lx + offsetX;
    const gy = ay - ly;
    const cellIdx = gridIndexAt(lx - offsetX, ly, p.columns, p.tile, p.gap);
    const st = cellIdx === null ? undefined : p.stickers[cellIdx - p.leading];
    if (!st || cellIdx === null) return;
    const col = cellIdx % p.columns;
    const row = Math.floor(cellIdx / p.columns);
    const step = p.tile + p.gap;
    const centerX = gx + col * step + p.tile / 2;
    const centerY = gy + row * step + p.tile / 2;
    gridOriginX.set(gx);
    gridOriginY.set(gy);
    grabDx.set(ax - centerX);
    grabDy.set(ay - centerY);
    lastSlotSV.set(NO_SLOT);
    lastPlaceSV.set(cellIdx - p.leading);
    lastEdgeSV.set(0);
    activeSV.set(true);
    liftScale.set(1);
    liftScale.set(withSpring(1.06, Motion.snap));

    const files = p.selected.includes(st.fileName) ? p.selected : [st.fileName];
    const uris = liftedStackUris(p.stickers, files, st.fileName);
    haptic('dragStart');
    p.onLift(st);
    dragRef.current = { files, uris };
    setDrag(dragRef.current);
  };

  const onHoverChange = (slot: number | null) => {
    if (!dragRef.current) return;
    if (slot !== null) haptic('tick');
    hoverRef.current = slot;
    setHover(slot);
  };

  const onGridPlaceChange = (at: number | null) => {
    const d = dragRef.current;
    if (!d) return;
    if (at === null) {
      if (previewRef.current) showOrder(null);
      return;
    }
    const order = live.current.stickers.map((s) => s.fileName);
    const next = moveTo(order, d.files, at);
    const shown = previewRef.current ?? order;
    if (next.join('/') !== shown.join('/')) {
      haptic('tick');
      showOrder(next);
    }
  };

  const onEdgeDirChange = (dir: number) => {
    clearTimer();
    if (!dragRef.current || dir === 0) return;
    const p = pageRef.current;
    if ((dir > 0 && p < live.current.pages - 1) || (dir < 0 && p > 0)) {
      pageTimer.current = setTimeout(() => {
        pageTimer.current = null;
        setPage((cur) => cur + (dir > 0 ? 1 : -1));
      }, PAGE_HOLD_MS);
    }
  };

  const end = (canceled: boolean) => {
    clearTimer();
    activeSV.set(false);
    liftScale.set(1);
    lastSlotSV.set(NO_SLOT);
    lastPlaceSV.set(NO_PLACE);
    lastEdgeSV.set(0);
    const d = dragRef.current;
    const h = hoverRef.current;
    dragRef.current = null;
    hoverRef.current = null;
    setDrag(null);
    setHover(null);
    if (canceled) {
      if (d) showOrder(null);
      return;
    }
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
      const ax = e.absoluteX;
      const ay = e.absoluteY;
      x.set(ax);
      y.set(ay);
      if (!activeSV.get()) return;

      const l = trayOnSV.get() ? traySV.get() : null;
      const slot = l ? traySlotAt(ax, ay, { ...l, scrollX: pageSV.get() * l.pageWidth }) : null;
      const slotCode = slot === null ? NO_SLOT : slot;
      if (slotCode !== lastSlotSV.get()) {
        lastSlotSV.set(slotCode);
        scheduleOnRN(onHoverChange, slot);
      }

      const overTray = l !== null && ay >= l.top - l.cellHeight;
      if (!overTray) {
        const at = gridPlaceAt(ax - gridOriginX.get(), ay - gridOriginY.get(), {
          columns: columnsSV.get(),
          tile: tileSize.get(),
          gap: gapSV.get(),
          leading: leadingSV.get(),
          count: countSV.get(),
        });
        const placeCode = at === null ? NO_PLACE : at;
        if (placeCode !== lastPlaceSV.get()) {
          lastPlaceSV.set(placeCode);
          scheduleOnRN(onGridPlaceChange, at);
        }
      } else if (lastPlaceSV.get() !== NO_PLACE) {
        lastPlaceSV.set(NO_PLACE);
        scheduleOnRN(onGridPlaceChange, null);
      }

      let edgeDir = 0;
      if (l !== null && ay >= l.top && ay <= l.top + l.rows * l.cellHeight) {
        if (ax > l.left + l.cols * l.cellWidth) edgeDir = 1;
        else if (ax < l.left + EDGE) edgeDir = -1;
      }
      if (edgeDir !== lastEdgeSV.get()) {
        lastEdgeSV.set(edgeDir);
        scheduleOnRN(onEdgeDirChange, edgeDir);
      }
    },
    onFinalize: (e) => {
      'worklet';
      scheduleOnRN(end, e.canceled);
    },
  });

  const liftedStyle = useAnimatedStyle(() => {
    const half = tileSize.get() / 2;
    return {
      transform: [
        { translateX: x.get() - grabDx.get() - layerOriginX.get() - half },
        { translateY: y.get() - grabDy.get() - layerOriginY.get() - half },
        { scale: liftScale.get() },
      ],
    };
  });

  const onLayerOrigin = useCallback(
    (origin: { x: number; y: number }) => {
      layerOriginX.set(origin.x);
      layerOriginY.set(origin.y);
    },
    [layerOriginX, layerOriginY]
  );

  const onTrayLayout = useCallback(
    (l: TrayLayout) => {
      traySV.set(l);
    },
    [traySV]
  );

  return {
    gesture,
    drag,
    preview,
    hover,
    page,
    setPage,
    liftedStyle,
    onLayerOrigin,
    onGridWidth: (w: number) => {
      gridWidth.current = w;
    },
    onTrayLayout,
  };
}
