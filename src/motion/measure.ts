/** Measures a view's place on screen (for morphs), with a timeout. */
import type React from 'react';
import type { View } from 'react-native';

/** What a `ref` on a `<View>` holds. */
export type ViewHandle = React.ComponentRef<typeof View>;

/** A view's place on screen, from `measureInWindow`. */
export interface WindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** How long to wait for the native measurement before opening without it. */
const MEASURE_TIMEOUT_MS = 120;

/**
 * Measures a view on screen and hands the rect on, or null when it is gone or
 * not laid out. Used to let a view grow out of the tile or card that opened it (U2).
 */
export function measureRect(view: ViewHandle | null, done: (rect: WindowRect | null) => void) {
  if (!view) {
    done(null);
    return;
  }
  // The answer comes back from native; if it never does (view gone, tests), open without it.
  let answered = false;
  const answer = (rect: WindowRect | null) => {
    if (answered) return;
    answered = true;
    clearTimeout(fallback);
    done(rect);
  };
  const fallback = setTimeout(() => answer(null), MEASURE_TIMEOUT_MS);
  view.measureInWindow((x, y, width, height) => answer(width > 0 && height > 0 ? { x, y, width, height } : null));
}
