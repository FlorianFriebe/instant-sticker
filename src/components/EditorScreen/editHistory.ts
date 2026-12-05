/** Undo/redo stack of serialized editor states; `index` points at the current one. */
export interface HistoryState {
  stack: string[];
  index: number;
}

/** Steps kept; older ones drop off the start. */
export const MAX_HISTORY = 50;

export const EMPTY_HISTORY: HistoryState = { stack: [], index: -1 };

/** Adds `key` after the current state (dropping any redo steps); same as current = no change. */
export function pushHistory(h: HistoryState, key: string, max = MAX_HISTORY): HistoryState {
  if (h.index >= 0 && h.stack[h.index] === key) return h;
  const stack = [...h.stack.slice(0, h.index + 1), key];
  const trimmed = stack.length > max ? stack.slice(stack.length - max) : stack;
  return { stack: trimmed, index: trimmed.length - 1 };
}

/** Moves `delta` steps (-1 undo, +1 redo); null when there is nowhere to go. */
export function stepHistory(h: HistoryState, delta: number): HistoryState | null {
  const index = h.index + delta;
  if (index < 0 || index >= h.stack.length) return null;
  return { stack: h.stack, index };
}

export const canUndo = (h: HistoryState) => h.index > 0;
export const canRedo = (h: HistoryState) => h.index >= 0 && h.index < h.stack.length - 1;
