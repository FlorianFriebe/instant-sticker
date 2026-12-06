import React, { createContext, useCallback, useContext } from 'react';
import type { ScrollViewProps } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

/** Extra ref the gallery attaches to its native scroll view (the UI-thread scroll offset reads it). */
export const GalleryScrollRef = createContext<((view: never) => unknown) | null>(null);

type ForwardedRef = React.Ref<never> | undefined;

/**
 * Scroll view of the gallery list. It runs inside the gesture system (a plain native scroll view
 * would claim the touch and cancel a pinch) and gives way to the pinch: once two fingers zoom,
 * the list stops scrolling, so nothing slides away under the zoom.
 */
export const GalleryScrollView: React.FC<ScrollViewProps & { ref?: ForwardedRef }> = ({
  ref: forwarded,
  ...props
}) => {
  const live = useContext(GalleryScrollRef);
  const attach = useCallback(
    (view: never) => {
      if (typeof forwarded === 'function') forwarded(view);
      else if (forwarded) (forwarded as { current: unknown }).current = view;
      if (!view) return;
      try {
        live?.(view);
      } catch {
        // No native scroll offset: the list's JS onScroll keeps the offset instead.
      }
    },
    [forwarded, live]
  );
  return <ScrollView {...props} ref={attach} yieldsToContinuousGestures />;
};
