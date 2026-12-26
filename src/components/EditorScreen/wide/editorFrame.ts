/** Which editor layout fits the window: phone sheet, tablet side panel (across) or wide sheet (upright). */

export type EditorFrame = 'phone' | 'side' | 'tall';

/** From this width the window counts as wide (tablet upright, unfolded foldable). */
const WIDE = 600;
/** From this width and across, image and side panel fit next to each other. */
const SIDE = 840;
/** Below this height the tab rail of the side panel no longer fits (split screen). */
const SIDE_MIN_HEIGHT = 560;
/** The wide sheet alone is about 520 dp high; below this nothing would be left of the picture. */
const TALL_MIN_HEIGHT = 700;
/** Phone sheet plus top bar need about 440 dp: below this height the tools start folded in. */
const LOW = 560;

export function editorFrameFor(width: number, height: number): EditorFrame {
  if (width >= SIDE && width > height && height >= SIDE_MIN_HEIGHT) return 'side';
  if (width >= WIDE && height >= TALL_MIN_HEIGHT) return 'tall';
  return 'phone';
}

/** So little height (split screen) that the open tools would cover the whole picture. */
export function toolsStartFolded(frame: EditorFrame, height: number): boolean {
  return frame === 'phone' && height < LOW;
}
