import { useEffect, useState } from 'react';
import { Motion } from '../../theme';

/**
 * Index of the frame to show while `visible`, advancing every frameDurationMs
 * (min 33 ms) or each GIF frame's own duration. With `once` it stops on the last frame for a moment and then
 * starts again, as "Einmal" ends in WhatsApp. "Hin und her" frames already
 * come mirrored from the renderer.
 */
export function useFrameLoop(
  visible: boolean,
  frames: string[],
  frameDurationMs: number,
  once = false,
  frameDurationsMs?: number[]
): number {
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    if (!visible || frames.length <= 1 || frameDurationMs <= 0) {
      return;
    }
    const delay = (idx: number) => frameDurationsMs?.[idx] ?? Math.max(33, frameDurationMs);
    let timer: ReturnType<typeof setTimeout>;
    let idx = 0;
    const advance = () => {
      idx = (idx + 1) % frames.length;
      setFrameIdx(idx);
      // "Einmal": the last frame stays a moment before it starts again.
      const step = delay(idx);
      timer = setTimeout(advance, once && idx === frames.length - 1 ? Math.max(step, Motion.playbackHoldMs) : step);
    };
    timer = setTimeout(advance, delay(0));
    return () => clearTimeout(timer);
  }, [visible, frames, frameDurationMs, once, frameDurationsMs]);

  return frames.length > 0 ? frameIdx % frames.length : 0;
}
