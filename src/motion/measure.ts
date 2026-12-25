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

/** Returns true when `rect` is a finite non-empty window rectangle. */
export function isValidRect(rect: WindowRect | null | undefined): rect is WindowRect {
  'worklet';
  return (
    rect !== null &&
    rect !== undefined &&
    Number.isFinite(rect.x) &&
    Number.isFinite(rect.y) &&
    Number.isFinite(rect.width) &&
    Number.isFinite(rect.height) &&
    rect.width > 0 &&
    rect.height > 0
  );
}

/** Expresses `origin` in the coordinate space of `container`. */
export function relativeRect(origin: WindowRect, container: WindowRect): WindowRect {
  'worklet';
  return {
    x: origin.x - container.x,
    y: origin.y - container.y,
    width: origin.width,
    height: origin.height,
  };
}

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

/** How long a page may take to lay out before going on without the place of a view on it. */
const LAYOUT_TIMEOUT_MS = 700;

/**
 * Place of `view` inside `page`, as soon as both are laid out (a page that was only just mounted
 * needs a few frames); null when that never happens.
 */
export function measureTogether(
  view: React.RefObject<ViewHandle | null>,
  page: React.RefObject<ViewHandle | null>
): Promise<WindowRect | null> {
  const giveUpAt = Date.now() + LAYOUT_TIMEOUT_MS;
  return new Promise((resolve) => {
    const attempt = () => {
      measureRect(view.current, (rect) => {
        measureRect(page.current, (frame) => {
          if (rect && frame) resolve(relativeRect(rect, frame));
          else if (Date.now() > giveUpAt) resolve(null);
          else requestAnimationFrame(attempt);
        });
      });
    };
    attempt();
  });
}
