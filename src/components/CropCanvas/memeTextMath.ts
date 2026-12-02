import type { MemeTextBox, MemeTextLayout } from '../../types';

/** Same limits as MemeTextBox.MIN_SIZE / MAX_SIZE in MemeTextStyle.kt. */
export const TEXT_BOX_MIN = 0.06;
export const TEXT_BOX_MAX = 1.5;
/** Line height relative to the text size, as MemeTextBox.LINE_HEIGHT in Kotlin. */
export const TEXT_LINE_HEIGHT = 1.12;

/** Which part of a text box is dragged. */
export type TextBoxHandle = 'left' | 'right' | 'top' | 'bottom' | 'corner';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Moves a box by a drag of (dx, dy) dp on a crop of cropW × cropH dp. */
export function moveTextBox(
  start: MemeTextBox,
  dx: number,
  dy: number,
  cropW: number,
  cropH: number
): MemeTextBox {
  return {
    ...start,
    x: clamp(start.x + dx / Math.max(1, cropW), 0, 1),
    y: clamp(start.y + dy / Math.max(1, cropH), 0, 1),
  };
}

/**
 * New extent of one side when its edge is dragged by `delta` (fraction of the
 * image). `sign` is +1 for the right/bottom edge and -1 for the left/top edge;
 * the opposite edge stays where it is.
 */
function dragEdge(center: number, size: number, delta: number, sign: 1 | -1) {
  const anchor = center - (sign * size) / 2;
  const nextSize = clamp(size + sign * delta, TEXT_BOX_MIN, TEXT_BOX_MAX);
  return { center: anchor + (sign * nextSize) / 2, size: nextSize };
}

/**
 * Resizes a box by dragging one of its handles: the side handles change only
 * the width or the height, the corner handle (bottom right) changes both.
 */
export function resizeTextBox(
  start: MemeTextBox,
  handle: TextBoxHandle,
  dx: number,
  dy: number,
  cropW: number,
  cropH: number
): MemeTextBox {
  const fx = dx / Math.max(1, cropW);
  const fy = dy / Math.max(1, cropH);
  let { x, y, w, h } = start;
  if (handle === 'left' || handle === 'right' || handle === 'corner') {
    const edge = dragEdge(x, w, fx, handle === 'left' ? -1 : 1);
    x = edge.center;
    w = edge.size;
  }
  if (handle === 'top' || handle === 'bottom' || handle === 'corner') {
    const edge = dragEdge(y, h, fy, handle === 'top' ? -1 : 1);
    y = edge.center;
    h = edge.size;
  }
  return { x, y, w, h };
}

/** Where the n-th new text appears: top, bottom, middle, then in between. */
const NEW_TEXT_Y = [0.15, 0.85, 0.5, 0.32, 0.68];

export function newTextBox(index: number): MemeTextBox {
  return { x: 0.5, y: NEW_TEXT_Y[index % NEW_TEXT_Y.length], w: 0.86, h: 0.2 };
}

/**
 * Rough layout used until (or when) the native layout is not available:
 * manual lines only, average glyph width 0.6 × the text size.
 * `aspect` is the width/height of the cropped image.
 */
export function estimateTextLayout(
  text: string,
  caps: boolean,
  box: MemeTextBox,
  aspect: number
): MemeTextLayout {
  const shown = caps ? text.trim().toUpperCase() : text.trim();
  const lines = shown.length > 0 ? shown.split('\n') : [''];
  const longest = Math.max(1, ...lines.map((l) => l.length));
  const byWidth = box.w / (longest * 0.6);
  const byHeight = box.h / Math.max(0.05, aspect) / (lines.length * TEXT_LINE_HEIGHT);
  return { fontRatio: Math.max(0.01, Math.min(byWidth, byHeight)), lines };
}
