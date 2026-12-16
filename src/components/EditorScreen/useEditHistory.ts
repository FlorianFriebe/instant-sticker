import { useEffect, useState } from 'react';
import { canRedo, canUndo, EMPTY_HISTORY, pushHistory, stepHistory, type HistoryState } from './editHistory';

/** A change counts as one step once the value stayed the same this long (drags, typing). */
const SETTLE_MS = 450;

/**
 * "Rückgängig" / "Wiederholen" for the editor: records `value` (JSON) once it settles
 * and restores earlier ones. Starts recording when `enabled` (after the auto crop).
 */
export function useEditHistory<T>(value: T, restore: (v: T) => void, enabled: boolean) {
  const key = JSON.stringify(value);
  const [h, setH] = useState<HistoryState>(EMPTY_HISTORY);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!enabled || held) return;
    const t = setTimeout(() => setH((prev) => pushHistory(prev, key)), h.index < 0 ? 0 : SETTLE_MS);
    return () => clearTimeout(t);
  }, [key, enabled, held, h.index]);

  const go = (delta: number) => {
    const current = h.stack[h.index];
    // A change that has not settled yet: undo goes back to the last recorded state first.
    if (delta < 0 && current !== undefined && current !== key) {
      restore(JSON.parse(current) as T);
      return;
    }
    const next = stepHistory(h, delta);
    const target = next?.stack[next.index];
    if (!next || target === undefined) return;
    setH(next);
    restore(JSON.parse(target) as T);
  };

  return {
    canUndo: canUndo(h) || (h.index >= 0 && h.stack[h.index] !== key),
    canRedo: canRedo(h),
    undo: () => go(-1),
    redo: () => go(1),
    checkpoint: () => {
      if (enabled) setH((prev) => pushHistory(prev, key));
    },
    beginStep: () => {
      if (enabled) setH((prev) => pushHistory(prev, key));
      setHeld(true);
    },
    endStep: () => setHeld(false),
  };
}
