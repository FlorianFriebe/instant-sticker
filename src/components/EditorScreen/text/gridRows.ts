/** Splits a list into rows for the emoji and picture grids, which scroll up and down inside the fixed tab height. */

/** How many cells of `cell` width (plus `gap` between them) fit into `width`; at least 1. */
export function cellsPerRow(width: number, cell: number, gap = 0): number {
  if (!(width > 0)) return 1;
  return Math.max(1, Math.floor((width + gap) / (cell + gap)));
}

/** The list cut into rows of `perRow` items. */
export function toRows<T>(list: readonly T[], perRow: number): T[][] {
  const n = Math.max(1, Math.floor(perRow));
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
}
