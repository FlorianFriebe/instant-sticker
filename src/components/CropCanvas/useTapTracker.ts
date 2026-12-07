import { useRef } from 'react';

/** A touch that moves less than TAP_SLOP dp and ends within TAP_MS counts as a tap. */
const TAP_SLOP = 8;
const TAP_MS = 350;

/**
 * Tells a short tap from a drag: `start` on touch down, `move` on every move,
 * `end` returns where the tap began (container coordinates) or null.
 */
export function useTapTracker() {
  const ref = useRef<{ x: number; y: number; pageX: number; pageY: number; at: number } | null>(null);
  return {
    start(x: number, y: number, pageX: number, pageY: number) {
      ref.current = { x, y, pageX, pageY, at: Date.now() };
    },
    cancel() {
      ref.current = null;
    },
    move(pageX: number, pageY: number, fingers: number) {
      const t = ref.current;
      if (t && (fingers >= 2 || Math.hypot(pageX - t.pageX, pageY - t.pageY) > TAP_SLOP)) ref.current = null;
    },
    end(): { x: number; y: number } | null {
      const t = ref.current;
      ref.current = null;
      return t && Date.now() - t.at <= TAP_MS ? { x: t.x, y: t.y } : null;
    },
  };
}
