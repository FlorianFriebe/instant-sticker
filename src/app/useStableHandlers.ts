/** Keeps callback props stable across renders, so memoised screens (the main tabs) skip redraws. */
import { useLayoutEffect, useRef, useState } from 'react';

type Handlers = Record<string, (...args: never[]) => unknown>;
type Call = (...args: unknown[]) => unknown;

/**
 * Returns an object with the same functions as `handlers`, but each one keeps its identity for the
 * whole life of the component and always calls the latest version. The set of keys must not change.
 */
export function useStableHandlers<T extends Handlers>(handlers: T): T {
  const latest = useRef(handlers);
  useLayoutEffect(() => {
    latest.current = handlers;
  });
  const [stable] = useState(() => {
    const out: Handlers = {};
    for (const key of Object.keys(handlers)) {
      const call: Call = (...args) => (latest.current[key] as Call | undefined)?.(...args);
      out[key] = call;
    }
    return out as T;
  });
  return stable;
}
