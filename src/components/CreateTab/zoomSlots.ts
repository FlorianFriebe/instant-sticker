import type { ZoomPlan } from './galleryLayout';

/** The two grids drawn over the list while pinching: even column counts in slot 0, odd ones in slot 1. */
export type Slots = readonly [ZoomPlan | null, ZoomPlan | null];

export interface SlotStore {
  get: () => Slots;
  set: (slot: 0 | 1 | number, plan: ZoomPlan | null) => void;
  clear: () => void;
  subscribe: (listener: () => void) => () => void;
}

/**
 * Tiny store for the zoom overlays (read with useSyncExternalStore), so that a step
 * during a pinch re-renders the two overlays and not the whole gallery list.
 */
export function createSlotStore(): SlotStore {
  let slots: Slots = [null, null];
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  return {
    get: () => slots,
    set: (slot, plan) => {
      if (slots[slot] === plan) return;
      slots = slot === 0 ? [plan, slots[1]] : [slots[0], plan];
      emit();
    },
    clear: () => {
      if (!slots[0] && !slots[1]) return;
      slots = [null, null];
      emit();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
