/**
 * Where the microphone and the round buttons beside it stand in "Trimmen → Ton" (#419). The microphone
 * is one view that never unmounts under a finger: that finger keeps recording while everything around
 * it changes. No React.
 */
import { SoundLayout } from '../../../theme';

/** big = in the middle of the recorder, before and while recording; ready = small next to the trash. */
export type MicPlace = 'big' | 'ready';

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

/** Height of the lower three rows, which the recorder takes. */
export const surfaceHeight = ({ row, rowGap }: Grid) => 3 * row + 2 * rowGap;

/** One of three equal columns. */
export const columnWidth = ({ width, gap }: Grid) => Math.max(0, (width - 2 * gap) / 3);

/** From the middle of the microphone to the middle of the trash (left) and the lock (right). */
export const sideReach = ({ width }: Grid) => Math.max(0, Math.min(SoundLayout.sideReach, (width - SoundLayout.sideColumn) / 2));

/** Size of the round buttons left and right of the microphone. */
export const sideSize = (grid: Grid) => Math.round(0.65 * micSize(grid));

/** Height below the line with the time. */
const micRoom = (grid: Grid) => surfaceHeight(grid) - SoundLayout.recordLine - SoundLayout.recordBottom;

const micSize = (grid: Grid) => Math.round(Math.min(micRoom(grid), SoundLayout.recordShare * grid.width));

/** The line on which the microphone and both buttons are centred, from the top of the recorder. */
export const micMiddle = (grid: Grid) => SoundLayout.recordLine + micRoom(grid) / 2;

export function micRect(place: MicPlace, grid: Grid): Rect {
  const { width, row, gap, rowGap } = grid;
  if (place === 'ready') {
    const column = columnWidth(grid);
    return { left: 2 * (column + gap), top: 0, width: (column - gap) / 2, height: row };
  }
  const size = micSize(grid);
  return { left: Math.max(0, (width - size) / 2), top: row + rowGap + micMiddle(grid) - size / 2, width: size, height: size };
}
