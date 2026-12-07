/** "Drehen": quarter turns and mirroring of the photo, and how crop boxes move with them. */
import type { NormalizedCrop } from '../../../types';

/** How the photo is turned: mirrored left/right first (`flipH`), then `turns` × 90° clockwise. */
export interface Orientation {
  turns: number;
  flipH: boolean;
}

export const NO_ORIENTATION: Orientation = { turns: 0, flipH: false };

export const isOriented = (o: Orientation) => o.turns !== 0 || o.flipH;

/** One more quarter turn clockwise. */
export function turnClockwise(o: Orientation): Orientation {
  return { turns: (o.turns + 1) % 4, flipH: o.flipH };
}

/**
 * Mirrors what is on screen. Mirroring after a turn equals mirroring first and
 * turning the other way, so the turns are inverted.
 */
export function mirror(o: Orientation): Orientation {
  return { turns: (4 - o.turns) % 4, flipH: !o.flipH };
}

/** The crop on the turned picture that covers the same part of the image. */
export function turnCropClockwise(c: NormalizedCrop): NormalizedCrop {
  return { x: 1 - (c.y + c.height), y: c.x, width: c.height, height: c.width };
}

/** The crop on the mirrored picture that covers the same part of the image. */
export function mirrorCrop(c: NormalizedCrop): NormalizedCrop {
  return { x: 1 - (c.x + c.width), y: c.y, width: c.width, height: c.height };
}

/** Value shown under "Drehen" in the tool dial, e.g. "90°" or "90° ⇆". */
export function orientationLabel(o: Orientation): string {
  return `${o.turns * 90}°${o.flipH ? ' ⇆' : ''}`;
}
