/** Where the picture lies in the editor's canvas area: this part flies from and to its gallery tile. */
import type { WindowRect } from '../../motion/measure';
import { Space } from '../../theme';
import { fitMedia } from '../CropCanvas/cropMath';

export interface HeroPicture {
  /** Size of the media in pixels. */
  mediaWidth: number;
  mediaHeight: number;
  /** Room the tool sheet covers at the bottom of the canvas area. */
  reservedBottom: number;
  /** Extra room above and below (tablet across). */
  padTop: number;
  padBottom: number;
}

/** Same spacing as `EditorCanvas`: the canvas inside its margins, the picture fitted into it. */
export function heroPictureRect(width: number, height: number, picture: HeroPicture): WindowRect {
  'worklet';
  const left = Space.lg;
  const top = picture.padTop + Space.xs;
  const cw = Math.max(0, width - Space.lg * 2);
  const ch = Math.max(0, height - top - picture.padBottom - picture.reservedBottom - Space.xs);
  if (picture.mediaWidth <= 0 || picture.mediaHeight <= 0) return { x: left, y: top, width: cw, height: ch };
  const box = fitMedia(cw, ch, picture.mediaWidth, picture.mediaHeight);
  return { x: left + box.left, y: top + box.top, width: box.width, height: box.height };
}
