/** Fits the square preview into the measured area. */
import { Space } from '../../theme';

const STAGE_MAX = 420;

export function previewStageSize(width: number, height: number): number {
  return Math.max(0, Math.floor(Math.min(STAGE_MAX, width - 2 * Space.lg, height - Space.lg)));
}
