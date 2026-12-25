/** The pen stroke under the finger, outside React state so only its drawing follows the finger, not the whole canvas. */
import { useSyncExternalStore } from 'react';
import type { BrushStroke } from '../../types';

export interface LiveStroke {
  get: () => BrushStroke | null;
  set: (stroke: BrushStroke | null) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createLiveStroke(): LiveStroke {
  let current: BrushStroke | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    set: (stroke) => {
      if (stroke === current) return;
      current = stroke;
      listeners.forEach((l) => l());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function useLiveStroke(live: LiveStroke): BrushStroke | null {
  return useSyncExternalStore(live.subscribe, live.get);
}
