/** What a tap on an outline kind does: another kind switches on, the chosen kind again turns the outline off. */
import type { BorderKind } from '../../../types';

export interface BorderKindTap {
  kind: BorderKind;
  widthPx: number;
}

/**
 * `shown` = the kind that looks chosen (null when the outline is off). Tapping it again turns
 * the outline off (width 0, kind kept); tapping any kind while off brings back `lastWidthPx`
 * (or `defaultWidthPx` when there is none).
 */
export function tapBorderKind(
  shown: BorderKind | null,
  tapped: BorderKind,
  widthPx: number,
  lastWidthPx: number,
  defaultWidthPx: number
): BorderKindTap {
  if (shown === tapped && widthPx > 0) return { kind: tapped, widthPx: 0 };
  if (widthPx > 0) return { kind: tapped, widthPx };
  return { kind: tapped, widthPx: lastWidthPx > 0 ? lastWidthPx : defaultWidthPx };
}

/** The kind that looks chosen: none while the outline is off. */
export function shownBorderKind(kind: BorderKind, widthPx: number): BorderKind | null {
  return widthPx > 0 ? kind : null;
}
