import { useEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { usePinchGesture } from 'react-native-gesture-handler';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import { Motion, Space } from '../../theme';
import {
  GALLERY_COLUMNS,
  GALLERY_COLUMNS_KEY,
  MAX_GALLERY_COLUMNS,
  MIN_GALLERY_COLUMNS,
  parseColumns,
  tileSizeFor,
  type ZoomPlan,
  zoomPlan,
  zoomProgress,
  zoomRatio,
} from './galleryLayout';

const LABEL_MS = 1200;
/** Below this pinch (log scale) nothing happens yet, so a two-finger scroll does not zoom. */
const DEAD_ZONE = 0.03;
/** Let go past this point and the grid finishes the step; before it, it goes back. */
const COMMIT_AT = 0.35;

interface GalleryColumnsOptions {
  /** Current scroll offset, the content y of the first grid row, the list height and the item count. */
  scrollInfo: () => { scrollY: number; gridTop: number; viewHeight: number; count: number };
  /** Moves the (new) list to an offset without animation. */
  scrollTo: (offset: number) => void;
}

/**
 * Gallery columns, changed with two fingers like the Samsung gallery: while pinching,
 * the grid scales with the fingers and cross-fades into the next grid (one more or one
 * less per row), pinned at the first visible row. Letting go finishes or undoes the step.
 */
export function useGalleryColumns({ scrollInfo, scrollTo }: GalleryColumnsOptions) {
  const [columns, setColumns] = useState(GALLERY_COLUMNS);
  const [pinching, setPinching] = useState(false);
  /** The grid being pinched towards, drawn over the list while pinching. */
  const [plan, setPlan] = useState<ZoomPlan | null>(null);
  /** Where the next list opens after a step, and how many tiles it renders up to there. */
  const [openAt, setOpenAt] = useState<{ offset: number; items: number } | null>(null);
  /** "4 pro Reihe", shown briefly after a step. */
  const [label, setLabel] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const planRef = useRef<ZoomPlan | null>(null);
  const waiting = useRef(false);

  const cols = useSharedValue(GALLERY_COLUMNS);
  const target = useSharedValue(GALLERY_COLUMNS);
  const progress = useSharedValue(0);
  const ratio = useSharedValue(1);
  const anchorY = useSharedValue(0);
  const width = useSharedValue(0);
  const height = useSharedValue(0);

  useEffect(() => {
    WaStickerBridge.getAppValue(GALLERY_COLUMNS_KEY)
      .then((v) => {
        const n = parseColumns(v);
        cols.set(n);
        target.set(n);
        setColumns(n);
      })
      .catch(() => undefined);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [cols, target]);

  const show = (n: number) => {
    if (timer.current) clearTimeout(timer.current);
    setLabel(`${n} pro Reihe`);
    timer.current = setTimeout(() => setLabel(null), LABEL_MS);
  };

  /** The fingers chose a direction: lay out the grid we are heading for. */
  const prepare = (from: number, to: number) => {
    const info = scrollInfo();
    const next = zoomPlan(from, to, info.scrollY, info.gridTop, info.viewHeight, info.count);
    planRef.current = next;
    anchorY.set(next.anchorY);
    setPlan(next);
  };

  /** The step finished: switch the list to the new count; the overlay stays until it is in place. */
  const commit = () => {
    const p = planRef.current;
    if (!p) return;
    haptic('snap');
    waiting.current = true;
    const info = scrollInfo();
    const rows = Math.ceil((p.offsetAfter + info.viewHeight) / tileSizeFor(p.to)) + 1;
    setOpenAt({ offset: p.offsetAfter, items: Math.min(info.count, rows * p.to) });
    cols.set(p.to);
    target.set(p.to);
    setColumns(p.to);
    show(p.to);
    WaStickerBridge.setAppValue(GALLERY_COLUMNS_KEY, String(p.to)).catch(() => undefined);
  };

  /** The step was undone or is done: drop the overlay. */
  const reset = () => {
    planRef.current = null;
    setPlan(null);
  };

  const pinch = usePinchGesture({
    onActivate: () => {
      'worklet';
      target.set(cols.get());
      scheduleOnRN(setPinching, true);
    },
    onUpdate: (e) => {
      'worklet';
      const from = cols.get();
      if (Math.abs(Math.log(e.scale)) < DEAD_ZONE) {
        progress.set(0);
        return;
      }
      const want = e.scale < 1 ? from + 1 : from - 1;
      if (want < MIN_GALLERY_COLUMNS || want > MAX_GALLERY_COLUMNS) {
        progress.set(0);
        return;
      }
      if (want !== target.get()) {
        target.set(want);
        ratio.set(zoomRatio(from, want));
        progress.set(0);
        scheduleOnRN(prepare, from, want);
        return;
      }
      progress.set(zoomProgress(e.scale, from, want));
    },
    onDeactivate: () => {
      'worklet';
      if (target.get() !== cols.get() && progress.get() >= COMMIT_AT) {
        progress.set(
          withTiming(1, { duration: Motion.fadeMs }, (done) => {
            if (done) scheduleOnRN(commit);
          })
        );
      } else {
        target.set(cols.get());
        progress.set(
          withTiming(0, { duration: Motion.fadeMs }, (done) => {
            if (done) scheduleOnRN(reset);
          })
        );
      }
    },
    onFinalize: () => {
      'worklet';
      scheduleOnRN(setPinching, false);
    },
  });

  // Scale around the left edge of the first visible row, so it stays put.
  const pinned = (k: number) => {
    'worklet';
    return [
      { translateX: (Space.lg - width.get() / 2) * (1 - k) },
      { translateY: (anchorY.get() - height.get() / 2) * (1 - k) },
      { scale: k },
    ];
  };

  /** The list: grows or shrinks with the fingers and fades out. */
  const gridStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return { opacity: 1 - p, transform: pinned(Math.pow(ratio.get(), p)) };
  });
  /** The next grid: comes from the old tile size and fades in. */
  const overlayStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return { opacity: p, transform: pinned(Math.pow(ratio.get(), p - 1)) };
  });

  return {
    columns,
    label,
    pinch,
    pinching,
    plan,
    gridStyle,
    overlayStyle,
    openAt,
    onGridLayout: (e: LayoutChangeEvent) => {
      width.set(e.nativeEvent.layout.width);
      height.set(e.nativeEvent.layout.height);
    },
    /** Called once the list for the new column count is laid out. */
    onListReady: () => {
      if (!waiting.current || !planRef.current) return;
      waiting.current = false;
      scrollTo(planRef.current.offsetAfter);
      // One frame for the jump to land, then swap the overlay for the list.
      requestAnimationFrame(() => {
        progress.set(0);
        ratio.set(1);
        reset();
      });
    },
  };
}
