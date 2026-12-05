import { useEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { usePinchGesture } from 'react-native-gesture-handler';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import { Motion } from '../../theme';
import {
  GALLERY_COLUMNS,
  GALLERY_COLUMNS_KEY,
  MAX_GALLERY_COLUMNS,
  MIN_GALLERY_COLUMNS,
  parseColumns,
  pinchSteps,
  tileSizeFor,
  type ZoomPlan,
  zoomPlan,
  zoomRatio,
} from './galleryLayout';

/** Below this pinch (log scale) nothing happens yet, so a two-finger scroll does not zoom. */
const DEAD_ZONE = 0.03;
/** Let go past this point between two grids and the grid finishes on the next one; before it, on the nearer one. */
const COMMIT_AT = 0.35;

interface GalleryColumnsOptions {
  /** Current scroll offset, the content y of the first grid row, the list height and the item count. */
  scrollInfo: () => { scrollY: number; gridTop: number; viewHeight: number; count: number };
  /** Moves the (new) list to an offset without animation. */
  scrollTo: (offset: number) => void;
}

/** Two drawn grids besides the list: even column counts in slot 0, odd ones in slot 1. */
type Slots = [ZoomPlan | null, ZoomPlan | null];

/**
 * Gallery columns, changed with two fingers like a phone gallery: while pinching, the grid
 * scales around the fingers and cross-fades into the next grid; spreading further goes on to
 * the one after (one tick per step). Letting go settles on the nearer grid, and the photo under
 * the fingers keeps its height on screen.
 *
 * Neighbouring grids always differ in odd/even, so each column count has a fixed slot and a
 * slot only changes its content while it is invisible.
 */
export function useGalleryColumns({ scrollInfo, scrollTo }: GalleryColumnsOptions) {
  const [columns, setColumns] = useState(GALLERY_COLUMNS);
  const [pinching, setPinching] = useState(false);
  const [slots, setSlots] = useState<Slots>([null, null]);
  /** Where the next list opens after a step, and how many tiles it renders up to there. */
  const [openAt, setOpenAt] = useState<{ offset: number; items: number } | null>(null);
  const plans = useRef(new Map<number, ZoomPlan>());
  const target = useRef<number | null>(null);

  /** Column count of the list itself (changes once the new list is in place). */
  const base = useSharedValue(GALLERY_COLUMNS);
  /** Scale of the tiles against the list's own size: the fingers set it, release animates it. */
  const k = useSharedValue(1);
  const focalX = useSharedValue(0);
  const focalY = useSharedValue(0);
  /** Grid the pinch would settle on right now (for the step tick). */
  const nearest = useSharedValue(GALLERY_COLUMNS);
  const slotLo = useSharedValue(0);
  const slotHi = useSharedValue(0);
  const width = useSharedValue(0);
  const height = useSharedValue(0);

  useEffect(() => {
    WaStickerBridge.getAppValue(GALLERY_COLUMNS_KEY)
      .then((v) => {
        const n = parseColumns(v);
        base.set(n);
        nearest.set(n);
        setColumns(n);
      })
      .catch(() => undefined);
  }, [base, nearest]);

  /** The fingers are down: lay out every grid this pinch can reach, around the fingers. */
  const prepare = (from: number, fx: number, fy: number) => {
    const info = scrollInfo();
    plans.current.clear();
    for (let n = MIN_GALLERY_COLUMNS; n <= MAX_GALLERY_COLUMNS; n++) {
      if (n === from) continue;
      plans.current.set(n, zoomPlan(from, n, fx, fy, info.scrollY, info.gridTop, info.viewHeight, info.count));
    }
  };

  /** The pinch is between grids `lo` and `hi`: put them into their slots (the list draws `from`). */
  const showSlots = (lo: number, hi: number, from: number) => {
    setSlots((prev) => {
      const next: Slots = [prev[0], prev[1]];
      for (const n of [lo, hi]) {
        if (n !== from) next[n % 2] = plans.current.get(n) ?? null;
      }
      return next[0] === prev[0] && next[1] === prev[1] ? prev : next;
    });
  };

  /** The pinch settled on another grid: switch the list; the slot stays until the list is in place. */
  const commit = (to: number) => {
    const p = plans.current.get(to);
    if (!p) return;
    haptic('snap');
    target.current = to;
    const info = scrollInfo();
    const rows = Math.ceil((p.offsetAfter + info.viewHeight) / tileSizeFor(to)) + 1;
    setOpenAt({ offset: p.offsetAfter, items: Math.min(info.count, rows * to) });
    setColumns(to);
    WaStickerBridge.setAppValue(GALLERY_COLUMNS_KEY, String(to)).catch(() => undefined);
  };

  const reset = () => setSlots([null, null]);

  const pinch = usePinchGesture({
    onActivate: (e) => {
      'worklet';
      focalX.set(e.focalX);
      focalY.set(e.focalY);
      k.set(1);
      nearest.set(base.get());
      slotLo.set(base.get());
      slotHi.set(base.get());
      scheduleOnRN(prepare, base.get(), e.focalX, e.focalY);
      scheduleOnRN(setPinching, true);
    },
    onUpdate: (e) => {
      'worklet';
      const from = base.get();
      const log = Math.log(e.scale);
      const past = Math.max(0, Math.abs(log) - DEAD_ZONE);
      const lo = zoomRatio(from, MAX_GALLERY_COLUMNS);
      const hi = zoomRatio(from, MIN_GALLERY_COLUMNS);
      const next = Math.min(hi, Math.max(lo, Math.exp(Math.sign(log) * past)));
      k.set(next);
      const s = pinchSteps(next, from);
      if (s.lo !== slotLo.get() || s.hi !== slotHi.get()) {
        slotLo.set(s.lo);
        slotHi.set(s.hi);
        scheduleOnRN(showSlots, s.lo, s.hi, from);
      }
      const near = s.p >= 0.5 ? s.hi : s.lo;
      if (near !== nearest.get()) {
        nearest.set(near);
        scheduleOnRN(haptic, 'tick');
      }
    },
    onDeactivate: () => {
      'worklet';
      const from = base.get();
      const s = pinchSteps(k.get(), from);
      const to = s.p >= COMMIT_AT ? s.hi : s.lo;
      k.set(
        withTiming(zoomRatio(from, to), { duration: Motion.fadeMs }, (done) => {
          if (!done) return;
          if (to === from) scheduleOnRN(reset);
          else scheduleOnRN(commit, to);
        })
      );
    },
    onFinalize: () => {
      'worklet';
      scheduleOnRN(setPinching, false);
    },
  });

  /** Scale `s` around the fingers (RN scales around the view's centre). */
  const aroundFingers = (s: number) => {
    'worklet';
    return [
      { translateX: (focalX.get() - width.get() / 2) * (1 - s) },
      { translateY: (focalY.get() - height.get() / 2) * (1 - s) },
      { scale: s },
    ];
  };

  /** Opacity and transform of the layer that draws the `n`-column grid. */
  const layer = (n: number) => {
    'worklet';
    const from = base.get();
    const s = pinchSteps(k.get(), from);
    const opacity = n === s.lo ? 1 - s.p : n === s.hi ? s.p : 0;
    return { opacity, transform: aroundFingers(k.get() / zoomRatio(from, n)) };
  };

  /** The list: grows or shrinks with the fingers and fades out. */
  const gridStyle = useAnimatedStyle(() => layer(base.get()));
  const slotStyle0 = useAnimatedStyle(() => {
    const n = slotLo.get() % 2 === 0 ? slotLo.get() : slotHi.get();
    return n % 2 === 0 && n !== base.get() ? layer(n) : { opacity: 0 };
  });
  const slotStyle1 = useAnimatedStyle(() => {
    const n = slotLo.get() % 2 === 1 ? slotLo.get() : slotHi.get();
    return n % 2 === 1 && n !== base.get() ? layer(n) : { opacity: 0 };
  });

  return {
    columns,
    pinch,
    pinching,
    slots,
    gridStyle,
    slotStyles: [slotStyle0, slotStyle1] as const,
    openAt,
    onGridLayout: (e: LayoutChangeEvent) => {
      width.set(e.nativeEvent.layout.width);
      height.set(e.nativeEvent.layout.height);
    },
    /** Called once the list for the new column count is laid out. */
    onListReady: () => {
      const to = target.current;
      const p = to === null ? undefined : plans.current.get(to);
      if (to === null || !p) return;
      target.current = null;
      scrollTo(p.offsetAfter);
      // One frame for the jump to land, then swap the slot for the list.
      requestAnimationFrame(() => {
        base.set(to);
        nearest.set(to);
        slotLo.set(to);
        slotHi.set(to);
        k.set(1);
        reset();
      });
    },
  };
}
