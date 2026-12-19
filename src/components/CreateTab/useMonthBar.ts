import { useCallback, useState } from 'react';
import type { SharedValue } from 'react-native-reanimated';
import type { GalleryMediaItem } from '../../types';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import { firstIndexAt, monthLabel, SCRUB_MIN_SCREENS } from './galleryScrub';

interface MonthBarOptions {
  /** Scroll offset of the list (useLiveScroll). */
  scrollY: SharedValue<number>;
  items: GalleryMediaItem[];
  columns: number;
  /** Grid width. */
  width: number;
  /** Content y of the first grid row (below the list header). */
  gridTop: () => number;
}

/** State of the month bar on the gallery's right edge: scroll position, list and content height. */
export function useMonthBar({ scrollY, items, columns, width, gridTop }: MonthBarOptions) {
  const [listHeight, setListHeight] = useState(0);
  const [contentHeight, setContentHeightState] = useState(0);
  /** Height of the list header (inbox, filter pills): the bar starts below it. */
  const [headerHeight, setHeaderHeight] = useState(0);
  const setContentHeight = useCallback((h: number) => {
    const rounded = Math.round(h);
    setContentHeightState((prev) => (Math.abs(prev - rounded) < 2 ? prev : rounded));
  }, []);
  return {
    scrollY,
    setListHeight,
    setContentHeight,
    setHeaderHeight,
    /** Only a gallery longer than a couple of screens gets the bar. */
    visible: contentHeight > listHeight * SCRUB_MIN_SCREENS,
    maxScroll: Math.max(0, contentHeight - listHeight),
    trackTop: headerHeight,
    trackHeight: Math.max(0, listHeight - BOTTOM_NAV_SPACE - headerHeight),
    labelAt: (offset: number) => {
      const item = items[firstIndexAt(offset, gridTop(), columns, items.length, width)];
      return item ? monthLabel(item.dateAddedSec) : null;
    },
  };
}
