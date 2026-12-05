import { describe, expect, it, jest } from '@jest/globals';
import { zoomPlan } from '../components/CreateTab/galleryLayout';
import { createSlotStore } from '../components/CreateTab/zoomSlots';

describe('zoom slot store', () => {
  it('tells listeners only about real changes', () => {
    const store = createSlotStore();
    const listener = jest.fn();
    store.subscribe(listener);
    const plan = zoomPlan(3, 4, 100, 100, 0, 100, 700, 50);
    store.set(0, plan);
    store.set(0, plan);
    expect(store.get()).toEqual([plan, null]);
    store.clear();
    store.clear();
    expect(store.get()).toEqual([null, null]);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
