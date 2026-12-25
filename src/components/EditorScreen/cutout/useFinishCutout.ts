/** "Fertig" in the editor: waits until the cut-out picture has every change in full size, then goes on. */
import { useEffect, useRef, useState } from 'react';
import type { CutoutState } from './useCutout';

export function useFinishCutout({ settled, finish }: Pick<CutoutState, 'settled' | 'finish'>, open: () => void) {
  const [asked, setAsked] = useState(false);
  const go = useRef(open);
  useEffect(() => {
    go.current = open;
  }, [open]);

  useEffect(() => {
    if (!asked || !settled) return;
    // After the render that carries the finished picture, so the sticker gets that one.
    const frame = requestAnimationFrame(() => {
      setAsked(false);
      go.current();
    });
    return () => cancelAnimationFrame(frame);
  }, [asked, settled]);

  return {
    waiting: asked && !settled,
    done: () => {
      if (settled) {
        open();
        return;
      }
      setAsked(true);
      finish();
    },
  };
}
