/** State of "Trimmen → Frames": frames taken out and frames shown longer, by start time (ms). */
import { useState } from 'react';
import { toggleTime } from './frameEditMath';

export interface FrameEditsState {
  drops: number[];
  holds: number[];
  setDrops: (drops: number[]) => void;
  setHolds: (holds: number[]) => void;
  /** "Weg": takes the frame out (and no longer holds it), or puts it back. */
  toggleDrop: (atMs: number) => void;
  /** "Länger": shows the frame twice as long, or normal again. */
  toggleHold: (atMs: number) => void;
}

export function useFrameEdits(restored?: { frameDrops?: number[]; frameHolds?: number[] }): FrameEditsState {
  const [drops, setDrops] = useState<number[]>(restored?.frameDrops ?? []);
  const [holds, setHolds] = useState<number[]>(restored?.frameHolds ?? []);
  return {
    drops,
    holds,
    setDrops,
    setHolds,
    toggleDrop: (atMs) => {
      setDrops((d) => toggleTime(d, atMs));
      setHolds((h) => h.filter((t) => t !== atMs));
    },
    toggleHold: (atMs) => setHolds((h) => toggleTime(h, atMs)),
  };
}
