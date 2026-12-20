/** "Ecken füllen" (#316): default value, old saved values, names and the "found" chip text. */
import type { CornerFill, CornerFillMode } from '../../../types';

/** Start softness and depth into the middle when newly opening "Ecken füllen". */
export const CORNER_SOFTNESS_START = 35;
export const CORNER_DEPTH_START = 25;

export const CORNER_FILL_OFF: CornerFill = {
  mode: 'off',
  softnessPx: CORNER_SOFTNESS_START,
  depthPct: 0,
  color: '#FFFFFF',
  edgeColor: true,
  corners: 15,
  sides: false,
};

/** Button text of each kind (also shown on the "Ecken" button once a kind is chosen). */
export const CORNER_FILL_NAMES: Record<CornerFillMode, string> = {
  off: 'Aus',
  blur: 'Verlauf',
  extend: 'Weiterziehen',
  color: 'Farbe',
};

const MODES: CornerFillMode[] = ['off', 'blur', 'extend', 'color'];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * A saved value from any version. Old values: "edge" (Randfarbe) becomes "color" with the
 * "Rand" colour, the old "Übergang" (`transitionPx`) becomes the softness.
 */
export function normalizeCornerFill(raw: unknown): CornerFill {
  if (!raw || typeof raw !== 'object') return CORNER_FILL_OFF;
  const v = raw as Record<string, unknown>;
  const oldEdge = v.mode === 'edge';
  const mode = oldEdge ? 'color' : MODES.includes(v.mode as CornerFillMode) ? (v.mode as CornerFillMode) : 'off';
  const soft = typeof v.softnessPx === 'number' ? v.softnessPx : typeof v.transitionPx === 'number' ? v.transitionPx : CORNER_SOFTNESS_START;
  const depth = typeof v.depthPct === 'number' ? v.depthPct : 0;
  return {
    mode,
    softnessPx: clamp(Math.round(soft), 0, 100),
    depthPct: clamp(Math.round(depth), 0, 100),
    color: typeof v.color === 'string' ? v.color : CORNER_FILL_OFF.color,
    edgeColor: oldEdge || v.edgeColor === true,
    corners: typeof v.corners === 'number' ? v.corners & 15 : 15,
    sides: v.sides === true,
  };
}

/**
 * Opening the window: a fill that is off starts as "Verlauf" right away, on what the
 * detection found (all corners when it found nothing).
 */
export function openedCornerFill(value: CornerFill, foundCorners: number, foundSides: boolean): CornerFill {
  if (value.mode !== 'off') return value;
  return {
    ...value,
    mode: 'blur',
    softnessPx: CORNER_SOFTNESS_START,
    depthPct: CORNER_DEPTH_START,
    corners: foundCorners || (foundSides ? 0 : 15),
    sides: foundSides,
  };
}

const bits = (mask: number) => [0, 1, 2, 3].filter((i) => mask & (1 << i)).length;

/** Chip text after a crop, e.g. "2 leere Ecken gefunden"; null when nothing was found. */
export function foundLabel(corners: number, sides: boolean): string | null {
  const n = bits(corners);
  if (n === 0) return sides ? 'Leere Ränder gefunden' : null;
  return `${n} leere ${n === 1 ? 'Ecke' : 'Ecken'} gefunden`;
}
