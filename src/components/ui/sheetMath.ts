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
