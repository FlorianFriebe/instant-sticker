import { useEffect, useState } from 'react';
import { Motion } from '../theme';

/**
 * True while a list builds up for the first time (C3). It starts once `ready`
 * (the first items are there) and ends after the last staggered item has
 * landed, so items that mount later (scrolling, new items) don't stagger again.
 */
export function useListIntro(ready: boolean): boolean {
  const [state, setState] = useState<'waiting' | 'playing' | 'done'>('waiting');
  if (ready && state === 'waiting') setState('playing');
  useEffect(() => {
    if (state !== 'playing') return;
    const lastDiagonal = Motion.listStaggerMax; // generous upper bound
    const t = setTimeout(() => setState('done'), lastDiagonal * Motion.listStaggerMs + Motion.listItemMs);
    return () => clearTimeout(t);
  }, [state]);
  return state === 'playing';
}
