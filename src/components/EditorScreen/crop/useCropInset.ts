/** Stores a crop and the source-pixel offset from its last manual or automatic placement. */
import { useCallback, useState, type SetStateAction } from 'react';
import type { NormalizedCrop } from '../../../types';
import { cropPixelSteps, insetCropByPixels } from './insetMath';

export function useCropInset(initial: NormalizedCrop, width: number, height: number, locked: boolean) {
  const [state, setState] = useState({ base: initial, crop: initial, pixels: 0 });
  const setCrop = useCallback((next: SetStateAction<NormalizedCrop>) => {
    setState((current) => {
      const crop = typeof next === 'function' ? next(current.crop) : next;
      return { base: crop, crop, pixels: 0 };
    });
  }, []);
  const steps = cropPixelSteps(state.base, width, height, locked);
  const { pixels } = state;
  const canStep = (by: -1 | 1) => by < 0 ? pixels > steps.min : pixels < steps.max;
  const step = (by: -1 | 1) => {
    if (!canStep(by)) return false;
    setState((current) => {
      const limits = cropPixelSteps(current.base, width, height, locked);
      const next = Math.max(limits.min, Math.min(limits.max, current.pixels + by));
      return { ...current, crop: insetCropByPixels(current.base, limits, next), pixels: next };
    });
    return true;
  };
  /** Jumps to `next` pixels (the "Rand" ruler), kept inside the room around the frame. */
  const set = (next: number) => {
    setState((current) => {
      const limits = cropPixelSteps(current.base, width, height, locked);
      const value = Math.max(limits.min, Math.min(limits.max, Math.round(next)));
      if (value === current.pixels) return current;
      return { ...current, crop: insetCropByPixels(current.base, limits, value), pixels: value };
    });
  };
  return {
    crop: state.crop,
    setCrop,
    inset: {
      pixels,
      min: steps.min,
      max: steps.max,
      set,
      canShrink: canStep(-1),
      canGrow: canStep(1),
      step,
      reset: () => setState((current) => ({ ...current, crop: current.base, pixels: 0 })),
    },
  };
}
