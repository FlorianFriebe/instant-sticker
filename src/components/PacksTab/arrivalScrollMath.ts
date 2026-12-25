/** How far a pack page has to be scrolled so that the tile of a new sticker is in view. */

export interface ArrivalArea {
  /** Place of the tile in the grid, counting "+ Neu". */
  index: number;
  columns: number;
  tile: number;
  gap: number;
  /** Top edge of the grid in the scrolling content. */
  gridTop: number;
  /** Height of the scrolling window and the part of it the bottom bar covers. */
  viewport: number;
  covered: number;
}

/** 0 while the tile already shows; otherwise its row ends just above the bottom bar. */
export function arrivalScrollY({ index, columns, tile, gap, gridTop, viewport, covered }: ArrivalArea): number {
  if (index < 0 || columns <= 0 || viewport <= 0) return 0;
  const row = Math.floor(index / columns);
  const bottom = gridTop + row * (tile + gap) + tile;
  return Math.max(0, Math.round(bottom + gap - (viewport - covered)));
}
