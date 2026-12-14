/** Fits the square preview into the measured area above the export controls. */
import { Space } from '../../theme';

const STAGE_MAX = 420;
const PREFERRED_MIN = 200;
/** Space reserved for the information pills and their gap. */
const PILLS_SPACE = 44;

export function previewStageLayout(width: number, height: number) {
  const showPills = height >= PREFERRED_MIN + PILLS_SPACE + Space.lg;
  const availableHeight = height - (showPills ? PILLS_SPACE : 0) - Space.lg;
  const size = Math.max(0, Math.floor(Math.min(STAGE_MAX, width - 2 * Space.lg, availableHeight)));
  return { size, showPills };
}
