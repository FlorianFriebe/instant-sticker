/** The open tool sheet never takes more than this share of the screen when sizing the photo. */
export const MAX_SHEET_SHARE = 0.6;

/**
 * Tallest open sheet so far, for sizing the editor photo: grows with `measured`, never shrinks,
 * and ignores unreadable values and anything above MAX_SHEET_SHARE of the screen.
 */
export function tallestSheet(current: number, measured: number, screenHeight: number): number {
  if (!Number.isFinite(measured) || measured <= 0) return current;
  const capped = Math.min(measured, screenHeight * MAX_SHEET_SHARE);
  return Math.max(current, capped);
}
