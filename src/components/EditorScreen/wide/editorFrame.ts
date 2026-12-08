/** Which editor layout fits the window: phone sheet, tablet side panel (across) or wide sheet (upright). */

export type EditorFrame = 'phone' | 'side' | 'tall';

/** From this width the window counts as wide (tablet upright, unfolded foldable). */
const WIDE = 600;
/** From this width and across, image and side panel fit next to each other. */
const SIDE = 840;
/** Below this height the tools may scroll (e.g. split screen, app in the upper half). */
export const LOW_WINDOW = 480;

export function editorFrameFor(width: number, height: number): EditorFrame {
  if (width >= SIDE && width > height) return 'side';
  if (width >= WIDE) return 'tall';
  return 'phone';
}
