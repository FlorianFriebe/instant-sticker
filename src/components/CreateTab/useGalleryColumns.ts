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
  zoomOffset,
  zoomRatio,
} from './galleryLayout';

/** Below this pinch (log scale) nothing happens yet, so a two-finger scroll does not zoom. */
const DEAD_ZONE = 0.03;
/** Let go past this point between two grids and the grid settles on the next one; before it, on the nearer one. */
const COMMIT_AT = 0.35;

interface GalleryColumnsOptions {
  /** Current scroll offset, the content y of the first grid row and the item count. */
  scrollInfo: () => { scrollY: number; gridTop: number; count: number };
  /** Moves the list to an offset without animation. */
  scrollTo: (offset: number) => void;
}

/**
 * Gallery columns, changed with two fingers: while pinching, only the grid itself grows or
 * shrinks around the fingers (one tick per column step it passes). On release it finishes
 * the scale to the nearest grid, fades out for a moment, switches the column count (the list
 * re-lays out in place) and fades back in with the photo under the fingers at the same height.
 */
export function useGalleryColumns({ scrollInfo, scrollTo }: GalleryColumnsOptions) {
  const [columns, setColumns] = useState(GALLERY_COLUMNS);
  const [pinching, setPinching] = useState(false);
  /** Offset to jump to once the list has the new column count. */
  const pendingOffset = useRef<number | null>(null);

  /** Column count the scale is measured against (changes together with the reset of `k`). */
  const base = useSharedValue(GALLERY_COLUMNS);
  /** Scale of the grid: the fingers set it, release animates it. */
  const k = useSharedValue(1);
  const opacity = useSharedValue(1);
  const focalX = useSharedValue(0);
  const focalY = useSharedValue(0);
  /** Grid the pinch would settle on right now (for the step tick). */
  const nearest = useSharedValue(GALLERY_COLUMNS);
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

  /** The grid is faded out at the new tile size: switch the column count. */
  const commit = (from: number, to: number, fx: number, fy: number) => {
    haptic('snap');
    const info = scrollInfo();
    pendingOffset.current = zoomOffset(from, to, fx, fy, info.scrollY, info.gridTop, info.count);
    setColumns(to);
    WaStickerBridge.setAppValue(GALLERY_COLUMNS_KEY, String(to)).catch(() => undefined);
  };

  // The list has re-rendered with the new count: jump, reset the scale, fade back in.
  useEffect(() => {
    const offset = pendingOffset.current;
    if (offset === null) return;
    pendingOffset.current = null;
    requestAnimationFrame(() => {
      scrollTo(offset);
      base.set(columns);
      nearest.set(columns);
      k.set(1);
      requestAnimationFrame(() => opacity.set(withTiming(1, { duration: Motion.zoomSwapInMs })));
    });
  }, [columns, scrollTo, base, nearest, k, opacity]);

  const pinch = usePinchGesture({
    onActivate: (e) => {
      'worklet';
      focalX.set(e.focalX);
      focalY.set(e.focalY);
      nearest.set(base.get());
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
      const fx = focalX.get();
      const fy = focalY.get();
      k.set(
        withTiming(zoomRatio(from, to), { duration: Motion.fadeMs }, (done) => {
          if (!done || to === from) return;
          opacity.set(
            withTiming(0, { duration: Motion.zoomSwapOutMs }, (out) => {
              if (out) scheduleOnRN(commit, from, to, fx, fy);
            })
          );
        })
      );
    },
    onFinalize: () => {
      'worklet';
      scheduleOnRN(setPinching, false);
    },
  });

  /** The grid scaled around the fingers (RN scales around the view's centre). */
  const gridStyle = useAnimatedStyle(() => {
    const s = k.get();
    return {
      opacity: opacity.get(),
      transform: [
        { translateX: (focalX.get() - width.get() / 2) * (1 - s) },
        { translateY: (focalY.get() - height.get() / 2) * (1 - s) },
        { scale: s },
      ],
    };
  });

  return {
    columns,
    pinch,
    pinching,
    gridStyle,
    onGridLayout: (e: LayoutChangeEvent) => {
      width.set(e.nativeEvent.layout.width);
      height.set(e.nativeEvent.layout.height);
    },
  };
}
