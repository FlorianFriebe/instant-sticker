/** "Drehen": quarter turns, mirroring and a small tilt of the photo, and how crop boxes move with them. */
import type { NormalizedCrop } from '../../../types';

/**
 * How the photo is turned: mirrored left/right first (`flipH`), then `turns` × 90° clockwise,
 * then tilted by `angle` degrees clockwise (−45…45, zoomed in so no corners are empty).
 */
export interface Orientation {
  turns: number;
  flipH: boolean;
  angle?: number;
}

export const NO_ORIENTATION: Orientation = { turns: 0, flipH: false };

export const isOriented = (o: Orientation) => o.turns !== 0 || o.flipH || (o.angle ?? 0) !== 0;

/** Same orientation with another tilt (0 drops it). */
export function withAngle(o: Orientation, angle: number): Orientation {
  const { angle: _old, ...rest } = o;
  return angle === 0 ? rest : { ...rest, angle };
}

/** One more quarter turn clockwise. */
export function turnClockwise(o: Orientation): Orientation {
  return withAngle({ turns: (o.turns + 1) % 4, flipH: o.flipH }, o.angle ?? 0);
}

/**
 * Mirrors what is on screen. Mirroring after a turn equals mirroring first and
 * turning the other way, so the turns and the tilt are inverted.
 */
export function mirror(o: Orientation): Orientation {
  return withAngle({ turns: (4 - o.turns) % 4, flipH: !o.flipH }, -(o.angle ?? 0) || 0);
}

/** The crop on the turned picture that covers the same part of the image. */
export function turnCropClockwise(c: NormalizedCrop): NormalizedCrop {
  return { x: 1 - (c.y + c.height), y: c.x, width: c.height, height: c.width };
}

/** The crop on the mirrored picture that covers the same part of the image. */
export function mirrorCrop(c: NormalizedCrop): NormalizedCrop {
  return { x: 1 - (c.x + c.width), y: c.y, width: c.width, height: c.height };
}

/**
 * How much a `width`×`height` picture tilted by `angleDeg` must be magnified to fill
 * its own frame again (1 = no tilt). Same as `ImageOrientation.fillScale` in Kotlin.
 */
export function fillScale(width: number, height: number, angleDeg: number): number {
  if (width <= 0 || height <= 0) return 1;
  const a = (Math.min(45, Math.abs(angleDeg)) * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return Math.max((width * c + height * s) / width, (width * s + height * c) / height);
}

/** Value shown under "Drehen" in the tool dial, e.g. "90°", "87°" or "90° ⇆". */
export function orientationLabel(o: Orientation): string {
  return `${o.turns * 90 + (o.angle ?? 0)}°${o.flipH ? ' ⇆' : ''}`;
}
