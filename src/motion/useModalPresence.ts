/** Keeps a modal mounted during exit and rejects completions from superseded transitions. */
import { useCallback, useRef, useState } from 'react';

/** An animation may finish on the UI runtime before its callback reaches React. */
export function useModalPresence(visible: boolean) {
  const [mounted, setMounted] = useState(visible);
  const generation = useRef(0);

  if (visible && !mounted) setMounted(true);

  const begin = useCallback(() => ++generation.current, []);
  const invalidate = useCallback(() => { generation.current += 1; }, []);
  const finishExit = useCallback((version: number) => {
    if (generation.current === version) setMounted(false);
  }, []);

  return { mounted, begin, invalidate, finishExit };
}
