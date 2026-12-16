/** Pure helpers of the layer card: its 6-column grid and the align buttons that cycle on each tap. */
import type { MemeTextBox } from '../../../types';
import { alignLayer, type Alignment } from './elementTransformMath';

/** The layer card is a strict grid of 6 equal columns. */
export const CARD_COLUMNS = 6;

/** Width of a cell spanning `span` columns in a grid `width` wide with `gap` between columns. */
export function cellWidth(width: number, span: number, gap: number, columns = CARD_COLUMNS): number {
  const column = Math.max(0, (width - gap * (columns - 1)) / columns);
  return column * span + gap * (span - 1);
}

/** Left edge of column `index` (0-based). */
export function columnLeft(width: number, index: number, gap: number, columns = CARD_COLUMNS): number {
  return index * (cellWidth(width, 1, gap, columns) + gap);
}

export type AlignAxis = 'x' | 'y';

/** Order of the cycling align buttons: left → middle → right, top → middle → bottom. */
export const ALIGN_CYCLE: Record<AlignAxis, readonly Alignment[]> = {
  x: ['left', 'centerX', 'right'],
  y: ['top', 'centerY', 'bottom'],
};

const EPSILON = 0.001;

/** Where the layer is aligned on this axis right now, or null when it is nowhere aligned. */
export function currentAlignment(box: MemeTextBox, axis: AlignAxis, cropAspect: number): Alignment | null {
  return ALIGN_CYCLE[axis].find((a) => Math.abs(alignLayer(box, a, cropAspect)[axis] - box[axis]) < EPSILON) ?? null;
}

/** The next alignment of a cycling button; not aligned yet starts at left / top. */
export function nextAlignment(current: Alignment | null, axis: AlignAxis): Alignment {
  const cycle = ALIGN_CYCLE[axis];
  const at = current ? cycle.indexOf(current) : -1;
  return cycle[(at + 1) % cycle.length]!;
}
