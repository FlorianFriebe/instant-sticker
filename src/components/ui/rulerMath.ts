/**
 * Pure maths of `ScrubRuler` (scale moving under a fixed needle). Positions
 * are in dp along the scale, 0 = `min`. All functions are worklets, so the
 * gesture can run them on the UI thread; they have no React imports.
 */

export interface RulerGeometry {
  min: number;
  max: number;
  step: number;
  /** Distance between two steps on screen (dp). */
  pitch: number;
}

/** Number of steps between min and max. */
export function stepCount(g: RulerGeometry): number {
  'worklet';
  return g.step > 0 ? Math.round((g.max - g.min) / g.step) : 0;
}

/** Length of the whole scale (dp). */
export function scaleLength(g: RulerGeometry): number {
  'worklet';
  return stepCount(g) * g.pitch;
}

export function posFromValue(value: number, g: RulerGeometry): number {
  'worklet';
  if (g.step <= 0) return 0;
  const clamped = Math.min(g.max, Math.max(g.min, value));
  return ((clamped - g.min) / g.step) * g.pitch;
}

/** Value under the needle for scale position `pos`, rounded to a step. */
export function valueFromPos(pos: number, g: RulerGeometry): number {
  'worklet';
  if (g.pitch <= 0) return g.min;
  const steps = Math.round(pos / g.pitch);
  const raw = g.min + steps * g.step;
  return Number(Math.min(g.max, Math.max(g.min, raw)).toFixed(4));
}

/**
 * Named stops are magnets: within `radius` dp of a stop the scale stays on it,
 * so the value holds until the finger has clearly moved on.
 */
export function magnetize(pos: number, stopPositions: number[], radius: number): number {
  'worklet';
  let best = pos;
  let bestDist = radius;
  for (let i = 0; i < stopPositions.length; i++) {
    const stop = stopPositions[i]!;
    const d = Math.abs(pos - stop);
    if (d <= bestDist) {
      best = stop;
      bestDist = d;
    }
  }
  return best;
}

/** Where the scale settles after a release or a fling: magnet first, else the nearest step. */
export function settlePos(pos: number, stopPositions: number[], radius: number, g: RulerGeometry): number {
  'worklet';
  const length = scaleLength(g);
  const clamped = Math.min(length, Math.max(0, pos));
  const magnet = magnetize(clamped, stopPositions, radius);
  if (magnet !== clamped) return magnet;
  return g.pitch > 0 ? Math.round(clamped / g.pitch) * g.pitch : 0;
}

/** Which feedback a new value gets: firm on a named stop, a threshold at the ends, else a light tick. */
export function feedbackFor(value: number, stops: number[], min: number, max: number): 'snap' | 'threshold' | 'tick' {
  'worklet';
  for (let i = 0; i < stops.length; i++) {
    if (Math.abs(stops[i]! - value) < 1e-6) return 'snap';
  }
  if (value <= min || value >= max) return 'threshold';
  return 'tick';
}

/** Reads Android decimal-pad input, including a German decimal comma. */
export function parseRulerInput(text: string, min: number, max: number): number | undefined {
  const raw = text.trim().replace(',', '.');
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw)) return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined;
}
