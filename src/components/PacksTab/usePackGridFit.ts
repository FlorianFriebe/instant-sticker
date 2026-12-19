/**
 * Tablets and wide windows: measures the free space below the pack header so all 30 places of a
 * pack fit as large as possible without scrolling. Phones keep the 4-column grid that scrolls.
 */
import { useState } from 'react';
import { type LayoutChangeEvent, useWindowDimensions } from 'react-native';
import { GridLayout, Space } from '../../theme';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import { WIDE_WINDOW } from '../CreateTab/galleryLayout';
import { fitGrid } from './packGridMath';

export function usePackGridFit() {
  const { width: windowWidth } = useWindowDimensions();
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [gridTop, setGridTop] = useState(0);
  const wide = windowWidth >= WIDE_WINDOW;
  const fit =
    wide && viewport.height > 0
      ? fitGrid(
          viewport.width - GridLayout.edgeInset * 2,
          viewport.height - gridTop - BOTTOM_NAV_SPACE - Space.md,
          GridLayout.gap
        )
      : null;
  return {
    fit,
    /** On the scroll view: its visible size. */
    onViewportLayout: (e: LayoutChangeEvent) => {
      const { width, height } = e.nativeEvent.layout;
      setViewport((v) => (v.width === width && v.height === height ? v : { width, height }));
    },
    /** On the grid's wrapper: where the grid starts inside the scroll content. */
    onGridLayout: (e: LayoutChangeEvent) => setGridTop(e.nativeEvent.layout.y),
  };
}
