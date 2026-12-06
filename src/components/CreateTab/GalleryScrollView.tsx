import React from 'react';
import type { ScrollViewProps } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

/**
 * Scroll view of the gallery list. It runs inside the gesture system (a plain native scroll view
 * would claim the touch and cancel a pinch) and gives way to the pinch: once two fingers zoom,
 * the list stops scrolling, so nothing slides away under the zoom.
 */
export const GalleryScrollView: React.FC<ScrollViewProps & { ref?: React.Ref<never> }> = (props) => (
  <ScrollView {...props} yieldsToContinuousGestures />
);
