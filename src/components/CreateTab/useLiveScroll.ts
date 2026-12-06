import { useCallback } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { useAnimatedReaction, useAnimatedRef, useScrollOffset, useSharedValue } from 'react-native-reanimated';

/**
 * Scroll offset of the gallery list, read on the UI thread straight from the native scroll view.
 * The list's JS onScroll can lag far behind while the JS thread is busy (fast scrolling, new
 * thumbnails); a pinch that starts from such a stale offset zooms a different part of the gallery
 * and lands somewhere else. The JS value is only used until the first native event has arrived.
 */
export function useLiveScroll() {
  const ref = useAnimatedRef();
  const native = useScrollOffset(ref);
  /** Offset every reader uses (zoom, month bar). */
  const scrollY = useSharedValue(0);
  const seen = useSharedValue(false);

  useAnimatedReaction(
    () => native.get(),
    (now, before) => {
      if (before === null || now === before) return;
      seen.set(true);
      scrollY.set(now);
    }
  );

  /** For the list's JS onScroll: fallback until the native offset arrives. */
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!seen.get()) scrollY.set(e.nativeEvent.contentOffset.y);
    },
    [scrollY, seen]
  );

  /** `ref` goes on the native scroll view (GalleryScrollRef). */
  return { scrollY, ref, onScroll };
}
