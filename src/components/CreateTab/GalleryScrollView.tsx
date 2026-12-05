import React, { createContext, useContext } from 'react';
import type { ScrollViewProps } from 'react-native';
import { ScrollView, type usePinchGesture } from 'react-native-gesture-handler';

/** The gallery's pinch, which may take over from scrolling once two fingers are down. */
export const GalleryPinchContext = createContext<ReturnType<typeof usePinchGesture> | undefined>(undefined);

/**
 * Scroll view of the gallery list. It runs inside the gesture system (not as a plain native
 * scroll view), so a pinch that starts while the list already scrolls still wins: a native
 * scroll view would claim the touch for itself and cancel the pinch.
 */
export const GalleryScrollView: React.FC<ScrollViewProps & { ref?: React.Ref<never> }> = (props) => {
  const pinch = useContext(GalleryPinchContext);
  return <ScrollView {...props} simultaneousWith={pinch} />;
};
