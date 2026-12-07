/** "Look": filter presets and sliders as colour steps, the same that LookColors.kt applies. */
import type { LookFilter, LookSettings } from '../types';

/** One CSS-style filter step; Kotlin (`LookColors.kt`) builds the same colour matrix. */
export interface LookOp {
  op: 'brightness' | 'contrast' | 'saturate' | 'grayscale' | 'sepia';
  amount: number;
}

export const NEUTRAL_LOOK: LookSettings = { filter: 'none', brightness: 0, contrast: 0, saturation: 0 };

/** Filter presets as steps, in order. */
const PRESET_OPS: Record<LookFilter, LookOp[]> = {
  none: [],
  bw: [
    { op: 'grayscale', amount: 1 },
    { op: 'contrast', amount: 1.1 },
  ],
  sepia: [{ op: 'sepia', amount: 0.8 }],
  warm: [
    { op: 'sepia', amount: 0.3 },
    { op: 'saturate', amount: 1.2 },
    { op: 'brightness', amount: 1.03 },
  ],
  fade: [
    { op: 'contrast', amount: 0.8 },
    { op: 'saturate', amount: 0.7 },
    { op: 'brightness', amount: 1.08 },
  ],
  vivid: [
    { op: 'saturate', amount: 1.5 },
    { op: 'contrast', amount: 1.12 },
  ],
};

export function isNeutralLook(look: LookSettings): boolean {
  return look.filter === 'none' && look.brightness === 0 && look.contrast === 0 && look.saturation === 0;
}

/** Preset first, then the three sliders (each a factor 1 + value/100). */
export function lookOps(look: LookSettings): LookOp[] {
  const ops = [...PRESET_OPS[look.filter]];
  if (look.brightness !== 0) ops.push({ op: 'brightness', amount: 1 + look.brightness / 100 });
  if (look.contrast !== 0) ops.push({ op: 'contrast', amount: 1 + look.contrast / 100 });
  if (look.saturation !== 0) ops.push({ op: 'saturate', amount: 1 + look.saturation / 100 });
  return ops;
}

export type LookFilterStyle = RnFilter[];

type RnFilter =
  | { brightness: number }
  | { contrast: number }
  | { saturate: number }
  | { grayscale: number }
  | { sepia: number };

/** Same steps as React Native `filter` style, for the editor preview (Android 12+). */
export function previewFilter(look: LookSettings): RnFilter[] {
  return lookOps(look).map((o) => ({ [o.op]: o.amount }) as RnFilter);
}
