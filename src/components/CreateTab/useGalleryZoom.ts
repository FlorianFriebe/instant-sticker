import { useEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { usePinchGesture } from 'react-native-gesture-handler';
import { Easing, type SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic, usePagerGesture } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import { Motion } from '../../theme';
import { WIDE_WINDOW, columnsForTile, galleryGridFor, parseColumns, tileSizeFor } from './galleryLayout';
import { getCachedColumns, setCachedColumns } from './galleryColumnsStore';
import {
  anchorAt,
  scrollFor,
  visibleRange,
  zoomStep,
  pinchLog,
  type GridFrame,
  type ZoomAnchor,
} from './zoomMorph';

/** Where the zoom stands, read by every moving tile on the UI thread. */
export interface ZoomView {
  /** Grid at p = 0 and its scroll offset. */
  a: number;
  sA: number;
  /** Grid at p = 1 and its scroll offset. */
  b: number;
  sB: number;
  /** Real scroll offset of the list while the zoom layer covers it. */
  list: number;
  gridTop: number;
  /** Grid width during this zoom. */
  width: number;
}

/** Tiles the zoom layer draws: every photo visible in the grid or its neighbours. */
export interface ZoomMorph {
  first: number;
  last: number;
  /** Tile side the layer lays its tiles out at (the grid at the start, so the list's decoded images are reused). */
  baseSize: number;
}

interface GalleryZoomOptions {
  /** Loaded items. */
  count: number;
  /** Scroll offset of the list, live from the UI thread (useLiveScroll). */
  scrollY: SharedValue<number>;
  /** Moves the list to an offset without animation. */
  scrollTo: (offset: number) => void;
  /** Off while several photos are being picked. */
  enabled: boolean;
  /** Window size: the column range and start value depend on it (phone, tablet across, upright). */
  width: number;
  height: number;
  storagePrefix?: string;
}

const settle = Easing.bezier(...Motion.zoomCurve);

/** A value outside React state, so the zoom layer re-renders without the gallery list. */
export interface MorphStore {
  get: () => ZoomMorph | null;
  set: (next: ZoomMorph | null) => void;
  subscribe: (listener: () => void) => () => void;
}

function createMorphStore(): MorphStore {
  let value: ZoomMorph | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (next) => {
      value = next;
      listeners.forEach((l) => l());
    },
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

/**
 * Gallery columns, changed with two fingers like in the system galleries: every photo glides
 * from its place in the current grid to its place in the next, following the fingers, with the
 * photo under them kept in place. Letting go glides on into the nearer grid; then the list
 * takes the new column count and offset, exactly where the zoom layer stopped.
 */
export function useGalleryZoom({ count, scrollY, scrollTo, enabled, width, height, storagePrefix = "" }: GalleryZoomOptions) {
  const grid = galleryGridFor(width, height);
  const storageKey = storagePrefix + grid.key;
  const cachedInitial = getCachedColumns(storageKey);
  const startCols = cachedInitial ?? grid.initial;
  const pager = usePagerGesture();
  const [columns, setColumns] = useState(startCols);
  /** True once the persisted column count for the current window shape has been resolved. */
  const [ready, setReady] = useState(cachedInitial !== undefined);
  const [pinching, setPinching] = useState(false);
  const [morph] = useState(createMorphStore);
  const pending = useRef<number | null>(null);
  const columnsNow = useRef(columns);
  useEffect(() => {
    columnsNow.current = columns;
  }, [columns]);

  const cols = useSharedValue(startCols);
  const gridW = useSharedValue(width);
  const minCols = useSharedValue(grid.min);
  const maxCols = useSharedValue(grid.max);
  // One shared value per measure: several layouts arrive at once and must not overwrite each other.
  const gridTop = useSharedValue(0);
  const viewH = useSharedValue(0);
  const total = useSharedValue(0);
  const tail = useSharedValue(0);
  const frameNow = (): GridFrame => {
    'worklet';
    return {
      gridTop: gridTop.get(),
      height: viewH.get(),
      count: total.get(),
      tail: tail.get(),
      width: gridW.get(),
      min: minCols.get(),
      max: maxCols.get(),
    };
  };
  const anchor = useSharedValue<ZoomAnchor | null>(null);
  const zoom = useSharedValue({ a: startCols, b: startCols, base: 0, p: 0 });
  const view = useSharedValue<ZoomView>({ a: 0, sA: 0, b: 0, sB: 0, list: 0, gridTop: 0, width });
  const progress = useSharedValue(0);
  /** True while the zoom layer covers the list. */
  const active = useSharedValue(false);
  /** True once the zoom layer has drawn its tiles; until then the list stays where it is. */
  const layerShown = useSharedValue(false);
  /** A pinch that began while the last one was still handing over: ignored. */
  const ignored = useSharedValue(false);
  const nearest = useSharedValue(startCols);

  useEffect(() => {
    gridW.set(width);
  }, [width, gridW]);

  // Each window shape keeps its own columns: turning a tablet loads the other shape's value.
  const { key, min, max, initial } = grid;
  useEffect(() => {
    minCols.set(min);
    maxCols.set(max);
    let live = true;
    const fullKey = storagePrefix + key;
    const apply = (n: number) => {
      if (!live) return;
      setCachedColumns(fullKey, n);
      cols.set(n);
      setColumns(n);
      setReady(true);
    };
    const hit = getCachedColumns(fullKey);
    if (hit !== undefined) {
      apply(hit);
      return () => {
        live = false;
      };
    }
    WaStickerBridge.getAppValue(fullKey)
      .then((v) => apply(parseColumns(v, { min, max, initial })))
      .catch(() => apply(initial));
    return () => {
      live = false;
    };
  }, [key, min, max, initial, cols, minCols, maxCols, storagePrefix]);

  useEffect(() => {
    total.set(count);
  }, [count, total]);

  /** Mounts the tiles of grid `a` and both neighbours (so a step never waits for React). */
  const showTiles = (a: number, start: number, startCols: number) => {
    const f = frameNow();
    let first = f.count;
    let last = -1;
    for (const c of [a - 1, a, a + 1]) {
      const r = visibleRange(c, c === startCols ? start : scrollFor(anchor.get(), c, start, f), f);
      if (r.last < r.first) continue;
      first = Math.min(first, r.first);
      last = Math.max(last, r.last);
    }
    morph.set({ first, last, baseSize: tileSizeFor(startCols, f.width) });
  };

  /** Hand-over waiting for the list to draw the new grid: target offset and last tile it must show. */
  const settling = useRef<{ to: number; offset: number; last: number; timer: ReturnType<typeof setTimeout> } | null>(
    null
  );

  /**
   * Scrolls the list behind the zoom layer and tells the layer where it now stands, so the list
   * (and the header with it) is never shifted by a stale offset.
   */
  const jump = (offset: number) => {
    scrollTo(offset);
    view.modify((v) => {
      'worklet';
      return { ...v, list: offset };
    });
  };

  /** Two frames after the last jump the list is drawn at its new offset: take the layer away. */
  const hide = (to: number) => {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        cols.set(to);
        active.set(false);
        layerShown.set(false);
        morph.set(null);
      })
    );
  };

  /** The list shows the new grid: jump once more (its rows are measured now), then take the layer away. */
  const settled = () => {
    const s = settling.current;
    if (!s) return;
    settling.current = null;
    clearTimeout(s.timer);
    jump(s.offset);
    hide(s.to);
  };

  /** The zoom layer has stopped on its grid: hand over to the list. */
  const finish = (to: number, offset: number) => {
    if (to === columnsNow.current) {
      jump(offset);
      hide(to);
      return;
    }
    haptic('snap');
    pending.current = offset;
    setColumns(to);
    setCachedColumns(storagePrefix + grid.key, to);
    WaStickerBridge.setAppValue(storagePrefix + grid.key, String(to)).catch(() => undefined);
    // Tablets: the other orientation gets the columns with the same tile size, so turning
    // the device keeps the photos as big as they are now.
    if (width >= WIDE_WINDOW && height >= WIDE_WINDOW) {
      const other = galleryGridFor(height, width);
      const n = columnsForTile(tileSizeFor(to, width), other.width, other.min, other.max);
      setCachedColumns(storagePrefix + other.key, n);
      WaStickerBridge.setAppValue(storagePrefix + other.key, String(n)).catch(() => undefined);
    }
  };

  // The list has its new column count: move it to where the zoom layer stopped and keep the layer
  // up until the list has drawn every tile on screen (it builds a new grid up in steps).
  useEffect(() => {
    const offset = pending.current;
    if (offset === null) return;
    pending.current = null;
    const { last } = visibleRange(columns, offset, frameNow());
    settling.current = { to: columns, offset, last, timer: setTimeout(settled, Motion.zoomHandoffMaxMs) };
    requestAnimationFrame(() => jump(offset));
    // settled and frameNow only touch refs and shared values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columns, scrollTo]);

  /** From the list: the last tile it shows (after a column change, the hand-over waits for it). */
  const onShown = (lastIndex: number) => {
    const s = settling.current;
    // Not from inside the list's own update: jump on the next frame.
    if (s && lastIndex >= s.last) requestAnimationFrame(settled);
  };

  /** Recomputes both grids' offsets after the pinch moved between grids. */
  const place = (a: number, b: number) => {
    'worklet';
    const v = view.get();
    const f = frameNow();
    const start = cols.get();
    const at = (c: number) => (c === start ? v.list : scrollFor(anchor.get(), c, v.list, f));
    view.set({ ...v, a, sA: at(a), b, sB: at(b) });
  };

  const pinch = usePinchGesture({
    enabled,
    block: pager,
    onActivate: (e) => {
      'worklet';
      ignored.set(active.get());
      if (ignored.get()) return;
      const start = cols.get();
      const scroll = scrollY.get();
      const f = frameNow();
      anchor.set(anchorAt(e.focalX, e.focalY, start, scroll, f));
      zoom.set({ a: start, b: start, base: 0, p: 0 });
      view.set({ a: start, sA: scroll, b: start, sB: scroll, list: scroll, gridTop: f.gridTop, width: f.width });
      progress.set(0);
      nearest.set(start);
      active.set(true);
      scheduleOnRN(showTiles, start, scroll, start);
      scheduleOnRN(setPinching, true);
    },
    onUpdate: (e) => {
      'worklet';
      if (ignored.get()) return;
      const prev = zoom.get();
      const next = zoomStep(prev, pinchLog(e.scale, Motion.zoomDeadZone), frameNow());
      zoom.set(next);
      if (next.a !== prev.a || next.b !== prev.b) place(next.a, next.b);
      if (next.a !== prev.a) scheduleOnRN(showTiles, next.a, view.get().list, cols.get());
      progress.set(next.p);
      const near = next.p >= 0.5 ? next.b : next.a;
      if (near !== nearest.get()) {
        nearest.set(near);
        scheduleOnRN(haptic, 'tick');
      }
    },
    onDeactivate: () => {
      'worklet';
      if (ignored.get()) return;
      const z = zoom.get();
      const done = z.b !== z.a && z.p >= Motion.zoomCommitAt;
      const v = view.get();
      const to = done ? z.b : z.a;
      const offset = done ? v.sB : v.sA;
      progress.set(
        withTiming(done ? 1 : 0, { duration: Motion.zoomSettleMs, easing: settle }, (ok) => {
          if (ok) scheduleOnRN(finish, to, offset);
        })
      );
    },
    onFinalize: () => {
      'worklet';
      scheduleOnRN(setPinching, false);
    },
  });

  /** Moves the list (and with it the header) along with the zoom layer's scroll. */
  const listStyle = useAnimatedStyle(() => {
    if (!active.get() || !layerShown.get()) return { transform: [{ translateY: 0 }] };
    const v = view.get();
    const p = progress.get();
    return { transform: [{ translateY: v.list - (v.sA + (v.sB - v.sA) * p) }] };
  });

  return {
    columns,
    /** True once the saved column count for this window shape is known. */
    ready,
    /** Width of the grid (the window). */
    width,
    pinch,
    /** True while two fingers are on the grid (the list must not scroll then). */
    pinching,
    /** Tiles of the zoom layer; null while it is hidden. */
    morph,
    view,
    progress,
    active,
    layerShown,
    listStyle,
    onShown,
    onGridLayout: (e: LayoutChangeEvent) => viewH.set(e.nativeEvent.layout.height),
    onHeaderLayout: (e: LayoutChangeEvent) => gridTop.set(e.nativeEvent.layout.height),
    onFooterLayout: (e: LayoutChangeEvent) => tail.set(e.nativeEvent.layout.height),
  };
}
