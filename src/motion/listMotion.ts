/** List animations: items gliding to new places, popping in and shrinking out. */
import { Easing, FadeInDown, FadeOutDown, LinearTransition, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { Motion } from '../theme';

const [X1, Y1, X2, Y2] = Motion.glide.bezier;
const EASE = Easing.bezier(X1, Y1, X2, Y2);

/**
 * Layout animations shared by all grids and lists (micro-interactions chosen by
 * Flori on 2026-12-04, codes from the catalogue):
 * - C3 `diagonalIn`: a grid builds up diagonally from the top left, once.
 * - C6 `popIn`: a new item grows in at its place.
 * - C4 `shrinkOut` + `listLayout`: a removed item shrinks away and its
 *   neighbours glide onto the free place.
 */

/** Neighbours glide to their new place when an item comes or goes (C4, C6). */
export const listLayout = LinearTransition.duration(Motion.glide.duration).easing(EASE);

/** A new item grows in at its place (C6). */
export const popIn = ZoomIn.duration(Motion.listItemMs).easing(EASE);

/** A removed item shrinks away (C4). */
export const shrinkOut = ZoomOut.duration(Motion.listItemMs).easing(EASE);

/**
 * Entering animation for item `index` of a grid with `columns` columns that
 * builds up diagonally (C3). Items past `Motion.listStaggerMax` (or a negative
 * index) get none, so long lists and later pages appear at once.
 */
export function diagonalIn(index: number, columns: number) {
  if (index < 0 || index >= Motion.listStaggerMax) return undefined;
  const diagonal = (index % columns) + Math.floor(index / columns);
  return ZoomIn.duration(Motion.listItemMs)
    .easing(EASE)
    .delay(diagonal * Motion.listStaggerMs);
}

/** A bar or toast at the bottom rises in from below while it fades in (selection, undo, pack tray). */
export const barIn = FadeInDown.duration(Motion.listItemMs).easing(EASE);

/** … and sinks away the same way, a little quicker. */
export const barOut = FadeOutDown.duration(Motion.fadeMs).easing(EASE);
