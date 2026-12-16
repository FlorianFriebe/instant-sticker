/** "Look": filter presets and sliders as colour steps, the same that LookColors.kt applies. */
import type { LookFilter, LookSettings } from '../types';

/** One CSS-style filter step; Kotlin (`LookColors.kt`) builds the same colour matrix. */
export interface LookOp {
  op: 'brightness' | 'contrast' | 'saturate' | 'grayscale' | 'sepia' | 'warmth' | 'vignette';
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
  return (look.filter === 'none' || strengthOf(look) <= 0) && look.brightness === 0 && look.contrast === 0 &&
    look.saturation === 0 && !look.warmth && !look.vignette;
}

/**
 * One preset step at `k` (0–1) of its strength: factors move toward 1,
 * grayscale and sepia toward 0. k = 1 keeps the step as it is.
 */
export function scaleOp(o: LookOp, k: number): LookOp {
  const amount = o.op === 'grayscale' || o.op === 'sepia' ? o.amount * k : 1 + (o.amount - 1) * k;
  return { op: o.op, amount: Math.round(amount * 1000) / 1000 };
}

/** Filter strength as 0–1 (missing = full). */
const strengthOf = (look: LookSettings) => Math.min(1, Math.max(0, (look.strength ?? 100) / 100));

/** Preset, colour adjustments and finally edge darkening. */
export function lookOps(look: LookSettings): LookOp[] {
  const k = strengthOf(look);
  const ops = k <= 0 ? [] : PRESET_OPS[look.filter].map((o) => (k >= 1 ? o : scaleOp(o, k)));
  if (look.brightness !== 0) ops.push({ op: 'brightness', amount: 1 + look.brightness / 100 });
  if (look.contrast !== 0) ops.push({ op: 'contrast', amount: 1 + look.contrast / 100 });
  if (look.saturation !== 0) ops.push({ op: 'saturate', amount: 1 + look.saturation / 100 });
  if (look.warmth) ops.push({ op: 'warmth', amount: look.warmth / 50 });
  if (look.vignette) ops.push({ op: 'vignette', amount: look.vignette / 100 });
  return ops;
}

type RnFilter =
  | { brightness: number }
  | { contrast: number }
  | { saturate: number }
  | { grayscale: number }
  | { sepia: number };

/** Same steps as React Native `filter` style, for the editor preview (Android 12+). */
export function previewFilter(look: LookSettings): RnFilter[] {
  return lookOps(look)
    .filter(({ op }) => op !== 'warmth' && op !== 'vignette')
    .map((o) => ({ [o.op]: o.amount }) as RnFilter);
}
