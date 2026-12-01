import { useEffect, useState } from 'react';

/** Index of the frame to show while `visible`, advancing every frameDurationMs (min 33 ms). */
export function useFrameLoop(
  visible: boolean,
  frames: string[],
  frameDurationMs: number
): number {
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    if (!visible || frames.length <= 1 || frameDurationMs <= 0) {
      return;
    }
    const timer = setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % frames.length);
    }, Math.max(33, frameDurationMs));
    return () => clearInterval(timer);
  }, [visible, frames, frameDurationMs]);

  return frames.length > 0 ? frameIdx % frames.length : 0;
}
