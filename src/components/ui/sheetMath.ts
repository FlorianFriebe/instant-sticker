/** Pure gesture maths of `BottomSheet`, usable on the UI thread and in tests. */

/**
 * True when a sheet pulled down by `offset` (dp) and released with `velocityY`
 * (dp/s, down positive) should close: flung down fast, or pulled past
 * `commitFraction` of its height without being flung back up.
 */
export function sheetRelease(
  offset: number,
  velocityY: number,
  height: number,
  commitFraction: number,
  commitVelocity: number,
): boolean {
  'worklet';
  if (velocityY > commitVelocity) return true;
  if (velocityY < -commitVelocity) return false;
  return offset > height * commitFraction;
}

/** Resolves a two-position tool sheet drag from its previous target, even mid-spring. */
export function toolSheetTarget(
  collapsed: boolean,
  canceled: boolean,
  delta: number,
  velocity: number,
  travel: number,
  commitFraction: number,
  commitVelocity: number
): boolean {
  'worklet';
  if (canceled) return collapsed;
  if (Math.abs(velocity) > commitVelocity) return velocity > 0;
  if (Math.abs(delta) > travel * commitFraction) return delta > 0;
  return collapsed;
}
