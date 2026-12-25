/** Measured scrolling range and live position for pack list and sticker grid scrubbers. */
import { useCallback, useRef, useState, type RefObject } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { NAV_BAR_BOTTOM } from '../navMetrics';

/** Grace window after programmatic scrub jumps so stale native onScroll events do not fight scrollY. */
const SCRUB_GUARD_MS = 160;

export function usePackScrubber(ref: RefObject<ScrollViewInstance | null>, topInset = 0) {
  const scrollY = useSharedValue(0);
  const lastScrubAt = useRef(0);
  const [height, setHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const maxScroll = Math.max(0, contentHeight - height);

  const onContentSizeChange = useCallback((_width: number, next: number) => {
    setContentHeight(next);
  }, []);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (Date.now() - lastScrubAt.current < SCRUB_GUARD_MS) return;
      scrollY.set(event.nativeEvent.contentOffset.y);
    },
    [scrollY],
  );

  const onScrollTo = useCallback(
    (y: number) => {
      lastScrubAt.current = Date.now();
      scrollY.set(y);
      ref.current?.scrollTo({ y, animated: false });
    },
    [ref, scrollY],
  );

  return {
    scrollY,
    maxScroll,
    top: topInset,
    height,
    trackHeight: Math.max(0, height - topInset - NAV_BAR_BOTTOM),
    setHeight,
    onContentSizeChange,
    onScroll,
    onScrollTo,
  };
}
