/** State of removed frames, per-frame duration, and compatibility with older projects. */
import { useState } from 'react';
import type { FrameDurationEdit, FrameDurationFactor, StickerStyleConfig } from '../../../types';
import { changeFrameDrops, changeFrameFactors } from './frameEditMath';

interface Edits {
  drops: number[];
  factors: FrameDurationEdit[];
}

export function useFrameEdits(restored?: Pick<StickerStyleConfig, 'frameDrops' | 'frameHolds' | 'frameFactors'>) {
  const [edits, setEdits] = useState<Edits>(() => ({
    drops: restored?.frameDrops ?? [],
    factors: restored?.frameFactors ?? (restored?.frameHolds ?? []).map((atMs) => ({ atMs, factor: 2 })),
  }));
  return {
    ...edits,
    replace: setEdits,
    toggleDrop: (selection: number[], available: number[]) => setEdits(({ drops, factors }) => {
      const next = changeFrameDrops(drops, selection, available);
      if (next === drops) return { drops, factors };
      return { drops: next, factors: factors.filter(({ atMs }) => !next.includes(atMs)) };
    }),
    setFactor: (selection: number[], factor: FrameDurationFactor) => setEdits(({ drops, factors }) => ({
      drops: drops.filter((atMs) => !selection.includes(atMs)),
      factors: changeFrameFactors(factors, selection, factor),
    })),
  };
}
