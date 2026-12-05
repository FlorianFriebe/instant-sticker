import { useEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { usePinchGesture } from 'react-native-gesture-handler';
import { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { glide, haptic } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import {
  columnsAfterPinch,
  GALLERY_COLUMNS,
  GALLERY_COLUMNS_KEY,
  parseColumns,
  pinchScaleLimits,
  scrollAfterColumns,
  tileSizeFor,
} from './galleryLayout';

const LABEL_MS = 1200;

interface GalleryColumnsOptions {
  /** Current scroll offset and the content y of the first grid row. */
  scrollInfo: () => { scrollY: number; gridTop: number; viewHeight: number; count: number };
  /** Moves the (new) list to an offset without animation. */
  scrollTo: (offset: number) => void;
}

/**
 * Number of gallery columns, changed with two fingers like a phone gallery: the grid
 * follows the fingers live (scaled around them), and on release it settles on the
 * nearest column count, keeping the photo under the fingers in place. Kept for next time.
 */
export function useGalleryColumns({ scrollInfo, scrollTo }: GalleryColumnsOptions) {
  const [columns, setColumns] = useState(GALLERY_COLUMNS);
  const [pinching, setPinching] = useState(false);
  /** "4 pro Reihe", shown briefly while pinching. */
  const [label, setLabel] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Where the next list opens after a column change, and how many tiles it renders up to there. */
  const [openAt, setOpenAt] = useState<{ offset: number; items: number } | null>(null);
  const pendingScroll = useRef<number | null>(null);

  const start = useSharedValue(GALLERY_COLUMNS);
  const target = useSharedValue(GALLERY_COLUMNS);
  const scale = useSharedValue(1);
  const focalX = useSharedValue(0);
  const focalY = useSharedValue(0);
  const width = useSharedValue(0);
  const height = useSharedValue(0);

  useEffect(() => {
    WaStickerBridge.getAppValue(GALLERY_COLUMNS_KEY)
      .then((v) => {
        const n = parseColumns(v);
        start.set(n);
        target.set(n);
        setColumns(n);
      })
      .catch(() => undefined);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [start, target]);

  const show = (n: number) => {
    if (timer.current) clearTimeout(timer.current);
    setLabel(`${n} pro Reihe`);
    timer.current = setTimeout(() => setLabel(null), LABEL_MS);
  };

  const stepped = (n: number) => {
    haptic('tick');
    show(n);
  };

  /** Fingers lifted at `s`: switch to the nearest count, then let the new grid glide to its size. */
  const settle = (from: number, s: number, fy: number) => {
    setPinching(false);
    const to = columnsAfterPinch(from, s);
    if (to === from) {
      scale.set(glide(1));
      return;
    }
    haptic('snap');
    const info = scrollInfo();
    const offset = scrollAfterColumns(from, to, info.scrollY, fy, info.gridTop, info.count);
    pendingScroll.current = offset;
    // Render every row down to the new offset plus a screen, so the jump lands on real tiles.
    const rows = Math.ceil((offset + info.viewHeight) / tileSizeFor(to)) + 1;
    setOpenAt({ offset, items: Math.min(info.count, rows * to) });
    // The new grid starts at the size the fingers left the old one, then glides to 1.
    scale.set((tileSizeFor(from) * s) / tileSizeFor(to));
    start.set(to);
    target.set(to);
    setColumns(to);
    WaStickerBridge.setAppValue(GALLERY_COLUMNS_KEY, String(to)).catch(() => undefined);
  };

  const pinch = usePinchGesture({
    onActivate: (e) => {
      'worklet';
      focalX.set(e.focalX);
      focalY.set(e.focalY);
      scheduleOnRN(setPinching, true);
    },
    onUpdate: (e) => {
      'worklet';
      const [min, max] = pinchScaleLimits(start.get());
      scale.set(Math.min(max * 1.08, Math.max(min * 0.92, e.scale)));
      const n = columnsAfterPinch(start.get(), e.scale);
      if (n !== target.get()) {
        target.set(n);
        scheduleOnRN(stepped, n);
      }
    },
    onDeactivate: () => {
      'worklet';
      scheduleOnRN(settle, start.get(), scale.get(), focalY.get());
    },
    onFinalize: () => {
      'worklet';
      scheduleOnRN(setPinching, false);
    },
  });

  // Scale around the fingers: the point under them stays put.
  const gridStyle = useAnimatedStyle(() => {
    const s = scale.get();
    return {
      transform: [
        { translateX: (focalX.get() - width.get() / 2) * (1 - s) },
        { translateY: (focalY.get() - height.get() / 2) * (1 - s) },
        { scale: s },
      ],
    };
  });

  return {
    columns,
    label,
    pinch,
    pinching,
    gridStyle,
    openAt,
    onGridLayout: (e: LayoutChangeEvent) => {
      width.set(e.nativeEvent.layout.width);
      height.set(e.nativeEvent.layout.height);
    },
    /** Called once the list for the new column count is laid out. */
    onListReady: () => {
      const offset = pendingScroll.current;
      if (offset === null) return;
      pendingScroll.current = null;
      scrollTo(offset);
      scale.set(glide(1));
    },
  };
}
