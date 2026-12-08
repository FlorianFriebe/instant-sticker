/**
 * Small shared choices kept as app values (e.g. which side the controls sit on): every screen
 * that uses one sees a change at once, and the app remembers it.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { WaStickerBridge } from '../native/waSticker';

/** The saved value if it is one of `allowed`, else `fallback`. */
export function parseChoice<T extends string>(raw: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.find((a) => a === raw) ?? fallback;
}

/** A hook for one choice: `[value, set]`, shared by every component that uses it. */
export function createAppChoice<T extends string>(key: string, allowed: readonly T[], fallback: T) {
  let value = fallback;
  let loaded = false;
  const listeners = new Set<() => void>();
  const emit = (next: T) => {
    value = next;
    for (const l of listeners) l();
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  };
  const load = () => {
    if (loaded) return;
    loaded = true;
    WaStickerBridge.getAppValue(key)
      .then((raw) => emit(parseChoice(raw, allowed, fallback)))
      .catch(() => undefined);
  };
  const set = (next: T) => {
    emit(next);
    WaStickerBridge.setAppValue(key, next).catch(() => undefined);
  };
  return function useAppChoice(): [T, (next: T) => void] {
    useEffect(load, []);
    return [useSyncExternalStore(subscribe, () => value), set];
  };
}
