/**
 * Dragging a chip of the element strip by its grip: where it lands, how far the other chips
 * step aside, and whether its label needs the fade. Worklets without React, so they are testable.
 */

/** Width of a text chip in the strip (the text fades out when it does not fit). */
export const TEXT_CHIP_WIDTH = 92;
/** Space between two chips (also how far the others step aside while one is dragged). */
export const CHIP_GAP = 6;
/** Width of an emoji or picture chip (grip plus the sticker). */
export const STICKER_CHIP_WIDTH = 52;

/** Place a dragged chip lands on: the last chip whose centre the dragged chip's centre has passed. */
export function dropIndex(lefts: number[], widths: number[], from: number, dx: number): number {
  'worklet';
  const n = lefts.length;
  if (from < 0 || from >= n) return from;
  const centre = lefts[from]! + widths[from]! / 2 + dx;
  let to = from;
  for (let i = from + 1; i < n; i++) if (centre > lefts[i]! + widths[i]! / 2) to = i;
  for (let i = from - 1; i >= 0; i--) if (centre < lefts[i]! + widths[i]! / 2) to = i;
  return to;
}

/** How far chip `i` steps aside while chip `from` (with `width` plus `gap`) is held over place `to`. */
export function makeRoomShift(i: number, from: number, to: number, width: number, gap: number): number {
  'worklet';
  if (from < 0 || i === from) return 0;
  if (from < to && i > from && i <= to) return -(width + gap);
  if (to < from && i >= to && i < from) return width + gap;
  return 0;
}

/** Room for the words inside a text chip (chip minus border, grip, number and gaps). */
const LABEL_ROOM = 52;
/** Average width of one character of the strip font, as a share of its size (Oswald is narrow). */
const CHAR_SHARE = 0.56;

/** True when `label` is wider than its chip, so it fades out at the right instead of ending. */
export function labelOverflows(label: string, fontSize: number): boolean {
  return [...label].length * fontSize * CHAR_SHARE > LABEL_ROOM;
}
