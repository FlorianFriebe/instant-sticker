import { useState } from 'react';
import { useSharedValue } from 'react-native-reanimated';
import type { GalleryMediaItem } from '../../types';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import { firstIndexAt, monthLabel, SCRUB_MIN_SCREENS } from './galleryScrub';

interface MonthBarOptions {
  items: GalleryMediaItem[];
  columns: number;
  /** Content y of the first grid row (below the list header). */
  gridTop: () => number;
}

/** State of the month bar on the gallery's right edge: scroll position, list and content height. */
export function useMonthBar({ items, columns, gridTop }: MonthBarOptions) {
  const scrollY = useSharedValue(0);
  const [listHeight, setListHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  return {
    scrollY,
    setListHeight,
    setContentHeight,
    /** Only a gallery longer than a couple of screens gets the bar. */
    visible: contentHeight > listHeight * SCRUB_MIN_SCREENS,
    maxScroll: Math.max(0, contentHeight - listHeight),
    trackHeight: listHeight - BOTTOM_NAV_SPACE,
    labelAt: (offset: number) => {
      const item = items[firstIndexAt(offset, gridTop(), columns, items.length)];
      return item ? monthLabel(item.dateAddedSec) : null;
    },
  };
}
