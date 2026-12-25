/**
 * Where the microphone stands in "Trimmen → Ton" (#419). It is one view that never unmounts, because
 * the finger on it keeps recording while everything around it changes. No React.
 */
import { Space } from '../../../theme';

/** tiles = "Datei wählen | Aufnehmen", recording = big and at the right, ready = small next to the trash. */
export type MicPlace = 'tiles' | 'recording' | 'ready';

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Grid {
  width: number;
  /** Height of one row, and the gaps beside and below it. */
  row: number;
  gap: number;
  rowGap: number;
}

/** Height of the lower three rows, which the tiles and the recording share. */
export const surfaceHeight = ({ row, rowGap }: Grid) => 3 * row + 2 * rowGap;

/** One of three equal columns. */
export const columnWidth = ({ width, gap }: Grid) => Math.max(0, (width - 2 * gap) / 3);

export function micRect(place: MicPlace, grid: Grid): Rect {
  const { width, row, gap, rowGap } = grid;
  const surface = surfaceHeight(grid);
  if (place === 'ready') {
    const column = columnWidth(grid);
    return { left: 2 * (column + gap), top: 0, width: (column - gap) / 2, height: row };
  }
  if (place === 'tiles') {
    const tile = Math.max(0, (width - gap) / 2);
    return { left: width - tile, top: row + rowGap, width: tile, height: surface };
  }
  const size = surface - 2 * Space.lg;
  return { left: Math.max(0, width - Space.lg - size), top: row + rowGap + Space.lg, width: size, height: size };
}
