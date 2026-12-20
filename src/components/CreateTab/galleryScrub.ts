/** Math of the gallery's month bar: thumb position for a scroll offset and the other way round. */
import { tileSizeFor, TILE_GAP } from './galleryLayout';

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

/** Show the month bar only when the grid is longer than this many screens. */
export const SCRUB_MIN_SCREENS = 2;

/** Where the thumb sits (0 = top, 1 = bottom) for a scroll offset. */
export function scrubFraction(scrollY: number, maxScroll: number): number {
  'worklet';
  if (maxScroll <= 0) return 0;
  return Math.min(1, Math.max(0, scrollY / maxScroll));
}

/** Scroll offset for a finger at `y` on a track `trackHeight` tall, with a thumb `thumb` tall. */
export function scrubOffset(y: number, trackHeight: number, thumb: number, maxScroll: number): number {
  'worklet';
  const room = trackHeight - thumb;
  if (room <= 0 || maxScroll <= 0) return 0;
  const f = Math.min(1, Math.max(0, (y - thumb / 2) / room));
  return Math.round(f * maxScroll);
}

/** Index of the first tile in the row at the top of the view for this offset. */
export function firstIndexAt(scrollY: number, gridTop: number, columns: number, count: number, width: number): number {
  if (count === 0) return -1;
  const pitch = tileSizeFor(columns, width) + TILE_GAP;
  const row = Math.max(0, Math.floor((scrollY - gridTop) / pitch));
  return Math.min(count - 1, row * columns);
}

/** "November 2026" for a time in seconds (local time). */
export function monthLabel(sec: number): string {
  const d = new Date(sec * 1000);
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
