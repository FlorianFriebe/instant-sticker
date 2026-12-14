/**
 * Pure gesture maths, usable on the UI thread (worklets) and in tests.
 */

/**
 * Clamp `value` to [min, max] with resistance past the edges: the further the
 * finger goes, the less the element follows (iOS-style rubber band).
 * `dimension` is the size the overshoot is measured against, `factor` the
 * stiffness from `Motion.rubberBand`.
 */
export function rubberBand(value: number, min: number, max: number, dimension: number, factor: number): number {
  'worklet';
  if (value >= min && value <= max) return value;
  const edge = value < min ? min : max;
  const over = Math.abs(value - edge);
  const eased = (over * dimension * factor) / (dimension + factor * over);
  return value < min ? edge - eased : edge + eased;
}

/** Undo edge resistance before continuing a drag from the visible position. */
export function dragFromVisible(
  origin: number,
  delta: number,
  min: number,
  max: number,
  dimension: number,
  factor: number,
): number {
  'worklet';
  const edge = Math.max(min, Math.min(max, origin));
  const over = origin - edge;
  const raw = over === 0 ? origin : edge + over / (factor * (1 - Math.abs(over) / dimension));
  return rubberBand(raw + delta, min, max, dimension, factor);
}

/** Continues the pager's drag in page units. */
export function pagerDragPosition(origin: number, delta: number, count: number, factor: number): number {
  'worklet';
  return dragFromVisible(origin, delta, 0, count - 1, 1, factor);
}

/**
 * Index a swipe should land on: one step in the swipe direction when it went
 * far enough or fast enough, otherwise back to `current`. Clamped to the range.
 */
export function swipeTarget(
  current: number,
  count: number,
  translation: number,
  velocity: number,
  step: number,
  commitFraction: number,
  commitVelocity: number,
): number {
  'worklet';
  const far = Math.abs(translation) > step * commitFraction;
  const fast = Math.abs(velocity) > commitVelocity && Math.sign(velocity) === Math.sign(translation);
  if (!far && !fast) return current;
  const dir = translation > 0 ? 1 : -1;
  return Math.min(count - 1, Math.max(0, current + dir));
}

/** Index of the item nearest to position `x` given evenly sized `step`s. */
export function nearestIndex(x: number, step: number, count: number): number {
  'worklet';
  if (step <= 0) return 0;
  return Math.min(count - 1, Math.max(0, Math.round(x / step)));
}
