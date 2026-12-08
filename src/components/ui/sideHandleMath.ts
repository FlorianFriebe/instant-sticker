/** What letting go of the side-panel handle does: move the panel across, fold it in or out, or nothing. */

export type FoldDecision = 'switch' | 'toggle' | 'none';

/**
 * [toward] is how far the finger went toward the middle of the screen (negative = toward the edge).
 * Open: far inward moves the panel to the other side; toward the edge past a third of the panel
 * (or past [collapseAt] where the panel has no width to slide) folds it in. Folded: inward opens it.
 */
export function foldDecision(
  toward: number,
  folded: boolean,
  canToggle: boolean,
  panelWidth: number,
  switchAt: number,
  collapseAt: number,
): FoldDecision {
  'worklet';
  if (folded) return canToggle && toward > collapseAt ? 'toggle' : 'none';
  if (toward > switchAt) return 'switch';
  const foldAt = panelWidth > 0 ? panelWidth / 3 : collapseAt;
  if (canToggle && -toward > foldAt) return 'toggle';
  return 'none';
}
