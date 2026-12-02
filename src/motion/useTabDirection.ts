import { useState } from 'react';

/**
 * Which way the user moved between tabs: 1 = to a tab further right, -1 = left,
 * 0 = not moved yet. Used to slide new content in from that side.
 */
export function useTabDirection(keys: readonly string[], active: string): number {
  const [previous, setPrevious] = useState(active);
  const [direction, setDirection] = useState(0);
  if (previous !== active) {
    // Derived from the previous render's tab (React's "adjust state on prop change").
    const from = keys.indexOf(previous);
    const to = keys.indexOf(active);
    setPrevious(active);
    setDirection(from < 0 || to < 0 ? 0 : Math.sign(to - from));
  }
  return direction;
}
