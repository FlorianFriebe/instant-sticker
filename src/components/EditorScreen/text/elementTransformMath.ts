/** Computes precise layer alignment and rotation in crop-relative coordinates. */
import type { MemeTextBox } from '../../../types';

export type Alignment = 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom';

export function alignLayer(box: MemeTextBox, alignment: Alignment, cropAspect: number): MemeTextBox {
  const aspect = cropAspect > 0 && Number.isFinite(cropAspect) ? cropAspect : 1;
  const radians = (box.r ?? 0) * Math.PI / 180;
  const cos = Math.abs(Math.cos(radians));
  const sin = Math.abs(Math.sin(radians));
  const halfW = Math.min(0.5, (box.w * cos + box.h * sin / aspect) / 2);
  const halfH = Math.min(0.5, (box.h * cos + box.w * sin * aspect) / 2);
  switch (alignment) {
    case 'left': return { ...box, x: halfW };
    case 'centerX': return { ...box, x: 0.5 };
    case 'right': return { ...box, x: 1 - halfW };
    case 'top': return { ...box, y: halfH };
    case 'centerY': return { ...box, y: 0.5 };
    case 'bottom': return { ...box, y: 1 - halfH };
  }
}

/** Adds a quarter-turn without leaving the signed angle field's range. */
export function turnLayer(box: MemeTextBox): MemeTextBox {
  return { ...box, r: ((box.r ?? 0) + 270) % 360 - 180 };
}
