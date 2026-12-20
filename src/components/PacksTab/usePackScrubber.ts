/** Measured scrolling range and live position for pack list and sticker grid scrubbers. */
import { useState, type RefObject } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { BOTTOM_NAV_SPACE } from '../BottomNav';

export function usePackScrubber(ref: RefObject<ScrollViewInstance | null>, topInset = 0) {
  const scrollY = useSharedValue(0);
  const [height, setHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const maxScroll = Math.max(0, contentHeight - height);
  return {
    scrollY,
    maxScroll,
    top: topInset,
    trackHeight: Math.max(0, height - topInset - BOTTOM_NAV_SPACE),
    setHeight,
    onContentSizeChange: (_width: number, next: number) => setContentHeight(next),
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => scrollY.set(event.nativeEvent.contentOffset.y),
    onScrollTo: (y: number) => {
      scrollY.set(y);
      ref.current?.scrollTo({ y, animated: false });
    },
  };
}
