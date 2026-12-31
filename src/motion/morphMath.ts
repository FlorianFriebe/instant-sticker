/** Geometry of a page or picture that grows out of its tile or card and shrinks back into it. */
import { Motion } from '../theme';
import type { WindowRect } from './measure';

interface Morph {
  /** The visible part, relative to the page. */
  clip: { left: number; top: number; width: number; height: number };
  /** Moves the full-size content (scaled around its middle) inside the clip. */
  translateX: number;
  translateY: number;
  scale: number;
}

function mix(from: number, to: number, p: number): number {
  'worklet';
  return from + (to - from) * p;
}

/**
 * One step of the way: at `p` = 0 the `focus` part of the content (the picture, the top of the page) fills `tile`,
 * at 1 the content lies at full size on the page (`width` × `height`). Both move together, so nothing slides
 * out of the clip or gets cut off at its side.
 */
export function morphAt(p: number, tile: WindowRect, width: number, height: number, focus: WindowRect): Morph {
  'worklet';
  const clip = {
    left: mix(tile.x, 0, p),
    top: mix(tile.y, 0, p),
    width: mix(tile.width, width, p),
    height: mix(tile.height, height, p),
  };
  const small = focus.width > 0 && focus.height > 0 ? Math.max(tile.width / focus.width, tile.height / focus.height) : 1;
  const scale = mix(small, 1, p);
  const focusX = focus.x + focus.width / 2;
  const focusY = focus.y + focus.height / 2;
  const x = mix(tile.x + tile.width / 2, focusX, p);
  const y = mix(tile.y + tile.height / 2, focusY, p);
  return {
    clip,
    translateX: x + scale * (width / 2 - focusX) - width / 2 - clip.left,
    translateY: y + scale * (height / 2 - focusY) - height / 2 - clip.top,
    scale,
  };
}

/** Close to its tile the moving surface fades, so the real tile underneath takes over without a cut. */
export function morphOpacity(p: number): number {
  'worklet';
  return Math.min(1, Math.max(0, p / Motion.morphFade));
}

/** The part of a page that shows in a card of this shape: its full width, from the top. */
export function pageTop(card: WindowRect, width: number): WindowRect {
  'worklet';
  return { x: 0, y: 0, width, height: card.width > 0 ? (width * card.height) / card.width : 0 };
}

/** Whether a card is really on the page (not scrolled away, not on the pane beside it). */
export function isOnPage(card: WindowRect, width: number, height: number): boolean {
  const x = card.x + card.width / 2;
  const y = card.y + card.height / 2;
  return x >= 0 && x <= width && y >= 0 && y <= height;
}
