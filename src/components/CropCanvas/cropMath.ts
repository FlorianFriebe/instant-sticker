/** Pure crop geometry: crop box, drag modes, aspect lock, view zoom and pan limits. */
import { HandleSize } from '../../theme';
import type { AspectLock, NormalizedCrop } from '../../types';

/**
 * Pure crop geometry. All crops are normalized to the media (0..1 on both
 * axes); "normRatio" is width/height of the crop in normalized units.
 */

export type DragMode =
  | 'NONE'
  | 'MOVE_CROP'
  | 'PAN_VIEW'
  | 'PINCH_VIEW'
  | 'TL'
  | 'TR'
  | 'BL'
  | 'BR'
  | 'T'
  | 'B'
  | 'L'
  | 'R';

export interface ViewTransform {
  zoom: number;
  panX: number;
  panY: number;
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const MIN_CROP_FRAC = 0.05;
export const MAX_VIEW_ZOOM = 5.0;

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/** Free edge around the picture on the canvas (dp), for its handles. */
const CANVAS_PAD = 10;

/** Where a picture of this size lies on a canvas of `cw` × `ch` before any zoom: as large as fits, centred. */
export function fitMedia(cw: number, ch: number, mediaWidth: number, mediaHeight: number): Box {
  'worklet';
  const availW = Math.max(40, cw - CANVAS_PAD * 2);
  const availH = Math.max(40, ch - CANVAS_PAD * 2);
  const scale = Math.min(availW / mediaWidth, availH / mediaHeight);
  const width = mediaWidth * scale;
  const height = mediaHeight * scale;
  return { left: (cw - width) / 2, top: (ch - height) / 2, width, height };
}

/** Width/height of a locked format ("4:5" → 0.8); null for free or an invalid ratio. */
export function getTargetPixelRatio(lock: AspectLock): number | null {
  if (lock === 'free') return null;
  const [w, h] = lock.split(':').map(Number);
  if (w === undefined || h === undefined || !(w > 0) || !(h > 0)) return null;
  return w / h;
}

export function fitCropToAspectLock(
  current: NormalizedCrop,
  mediaWidth: number,
  mediaHeight: number,
  lock: AspectLock
): NormalizedCrop {
  const pxRatio = getTargetPixelRatio(lock);
  if (!pxRatio || mediaWidth <= 0 || mediaHeight <= 0) return current;

  const normRatio = pxRatio * (mediaHeight / mediaWidth);
  const cx = current.x + current.width / 2;
  const cy = current.y + current.height / 2;

  let w = current.width;
  let h = w / normRatio;
  if (h > 1) {
    h = 1;
    w = h * normRatio;
  }
  if (w > 1) {
    w = 1;
    h = w / normRatio;
  }
  if (w < MIN_CROP_FRAC) {
    w = MIN_CROP_FRAC;
    h = w / normRatio;
  }
  if (h < MIN_CROP_FRAC) {
    h = MIN_CROP_FRAC;
    w = h * normRatio;
  }
  const cap = Math.min(1 / Math.max(w, 0.001), 1 / Math.max(h, 0.001), 1);
  w *= cap;
  h *= cap;

  const x = clamp(cx - w / 2, 0, Math.max(0, 1 - w));
  const y = clamp(cy - h / 2, 0, Math.max(0, 1 - h));
  return { x, y, width: w, height: h };
}

/** Which part of the crop (or the view) a touch at (touchX, touchY) grabs. */
export function detectDragMode(
  touchX: number,
  touchY: number,
  imgBox: Box,
  c: NormalizedCrop,
  viewZoom: number
): DragMode {
  if (imgBox.width <= 0 || imgBox.height <= 0) return 'NONE';

  const left = imgBox.left + c.x * imgBox.width;
  const top = imgBox.top + c.y * imgBox.height;
  const right = left + c.width * imgBox.width;
  const bottom = top + c.height * imgBox.height;
  const boxW = right - left;
  const boxH = bottom - top;
  const minSide = Math.min(boxW, boxH);

  // Adaptive handle hit-slop: shrinks on small boxes so the center ALWAYS stays draggable!
  const innerPad = Math.min(minSide * 0.24, HandleSize.cropInner);
  const outerSlop = HandleSize.cropOuter;

  // 1. Center-priority MOVE zone so moving small cutouts NEVER fails!
  if (
    touchX >= left + innerPad &&
    touchX <= right - innerPad &&
    touchY >= top + innerPad &&
    touchY <= bottom - innerPad
  ) {
    return 'MOVE_CROP';
  }

  // 2. Corner & edge handle detection (extends outward more than inward)
  const nearL = touchX >= left - outerSlop && touchX <= left + innerPad;
  const nearR = touchX >= right - innerPad && touchX <= right + outerSlop;
  const nearT = touchY >= top - outerSlop && touchY <= top + innerPad;
  const nearB = touchY >= bottom - innerPad && touchY <= bottom + outerSlop;

  if (nearL && nearT) return 'TL';
  if (nearR && nearT) return 'TR';
  if (nearL && nearB) return 'BL';
  if (nearR && nearB) return 'BR';

  const withinX = touchX >= left - outerSlop && touchX <= right + outerSlop;
  const withinY = touchY >= top - outerSlop && touchY <= bottom + outerSlop;

  if (nearT && withinX) return 'T';
  if (nearB && withinX) return 'B';
  if (nearL && withinY) return 'L';
  if (nearR && withinY) return 'R';

  // 3. Inside fallback (for ultra-tiny boxes) -> MOVE_CROP
  if (touchX >= left && touchX <= right && touchY >= top && touchY <= bottom) {
    return 'MOVE_CROP';
  }

  // 4. Dragging outside the crop box when zoomed in -> smoothly pan the zoomed image!
  if (viewZoom > 1.02) {
    return 'PAN_VIEW';
  }
  return 'NONE';
}

/**
 * New crop after dragging `mode` by (dx, dy) in normalized units from
 * `startCrop`. `normRatio` is null for free aspect.
 */
export function dragCrop(
  mode: DragMode,
  startCrop: NormalizedCrop,
  dx: number,
  dy: number,
  normRatio: number | null
): NormalizedCrop {
  if (mode === 'MOVE_CROP') {
    const nx = clamp(startCrop.x + dx, 0, 1 - startCrop.width);
    const ny = clamp(startCrop.y + dy, 0, 1 - startCrop.height);
    return {
      x: nx,
      y: ny,
      width: startCrop.width,
      height: startCrop.height,
    };
  }

  // Locked aspect ratio resizing (stays locked!)
  if (normRatio !== null) {
    const sLeft = startCrop.x;
    const sTop = startCrop.y;
    const sRight = startCrop.x + startCrop.width;
    const sBottom = startCrop.y + startCrop.height;
    const sCx = (sLeft + sRight) / 2;
    const sCy = (sTop + sBottom) / 2;

    if (mode === 'TL' || mode === 'TR' || mode === 'BL' || mode === 'BR') {
      const anchorX = mode === 'TL' || mode === 'BL' ? sRight : sLeft;
      const anchorY = mode === 'TL' || mode === 'TR' ? sBottom : sTop;
      const dirX = mode === 'TL' || mode === 'BL' ? -1 : 1;
      const dirY = mode === 'TL' || mode === 'TR' ? -1 : 1;

      const maxW = dirX === -1 ? anchorX : 1 - anchorX;
      const maxH = dirY === -1 ? anchorY : 1 - anchorY;
      const maxValidW = Math.min(maxW, maxH * normRatio);
      const minValidW = Math.max(MIN_CROP_FRAC, MIN_CROP_FRAC * normRatio);

      const rawW = startCrop.width + dirX * dx;
      const rawH = startCrop.height + dirY * dy;
      const wFromH = rawH * normRatio;
      const chosenW =
        Math.abs(rawW - startCrop.width) >= Math.abs(wFromH - startCrop.width)
          ? rawW
          : wFromH;

      const finalW = clamp(chosenW, Math.min(minValidW, maxValidW), maxValidW);
      const finalH = finalW / normRatio;

      const left = dirX === -1 ? anchorX - finalW : anchorX;
      const top = dirY === -1 ? anchorY - finalH : anchorY;
      return { x: left, y: top, width: finalW, height: finalH };
    }

    if (mode === 'L' || mode === 'R') {
      const anchorX = mode === 'L' ? sRight : sLeft;
      const dirX = mode === 'L' ? -1 : 1;
      const maxW = Math.min(dirX === -1 ? anchorX : 1 - anchorX, normRatio);
      const minW = Math.max(MIN_CROP_FRAC, MIN_CROP_FRAC * normRatio);
      const finalW = clamp(
        startCrop.width + dirX * dx,
        Math.min(minW, maxW),
        maxW
      );
      const finalH = finalW / normRatio;
      const left = dirX === -1 ? anchorX - finalW : anchorX;
      const top = clamp(sCy - finalH / 2, 0, Math.max(0, 1 - finalH));
      return { x: left, y: top, width: finalW, height: finalH };
    }

    if (mode === 'T' || mode === 'B') {
      const anchorY = mode === 'T' ? sBottom : sTop;
      const dirY = mode === 'T' ? -1 : 1;
      const maxH = Math.min(
        dirY === -1 ? anchorY : 1 - anchorY,
        1 / normRatio
      );
      const minH = Math.max(MIN_CROP_FRAC, MIN_CROP_FRAC / normRatio);
      const finalH = clamp(
        startCrop.height + dirY * dy,
        Math.min(minH, maxH),
        maxH
      );
      const finalW = finalH * normRatio;
      const top = dirY === -1 ? anchorY - finalH : anchorY;
      const left = clamp(sCx - finalW / 2, 0, Math.max(0, 1 - finalW));
      return { x: left, y: top, width: finalW, height: finalH };
    }
  }

  // Freeform resizing
  let left = startCrop.x;
  let top = startCrop.y;
  let right = startCrop.x + startCrop.width;
  let bottom = startCrop.y + startCrop.height;

  if (mode === 'TL' || mode === 'L' || mode === 'BL') {
    left = clamp(startCrop.x + dx, 0, right - MIN_CROP_FRAC);
  }
  if (mode === 'TR' || mode === 'R' || mode === 'BR') {
    right = clamp(right + dx, left + MIN_CROP_FRAC, 1);
  }
  if (mode === 'TL' || mode === 'T' || mode === 'TR') {
    top = clamp(startCrop.y + dy, 0, bottom - MIN_CROP_FRAC);
  }
  if (mode === 'BL' || mode === 'B' || mode === 'BR') {
    bottom = clamp(bottom + dy, top + MIN_CROP_FRAC, 1);
  }

  return {
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  };
}

/**
 * Keeps a zoomed view from panning the media out of sight; at 1× the view is
 * centred. `base` is the media box at 1×, `size` the canvas size.
 */
export function clampViewPan(
  tf: ViewTransform,
  base: Box,
  size: { width: number; height: number }
): ViewTransform {
  if (tf.zoom <= 1.01) return { zoom: 1, panX: 0, panY: 0 };
  const maxPanX = Math.max(0, (base.width * tf.zoom - size.width) / 2 + 48);
  const maxPanY = Math.max(0, (base.height * tf.zoom - size.height) / 2 + 48);
  return {
    zoom: tf.zoom,
    panX: clamp(tf.panX, -maxPanX, maxPanX),
    panY: clamp(tf.panY, -maxPanY, maxPanY),
  };
}

/**
 * View that shows `crop` as large as possible, filling `fill` of the canvas
 * (never zooming out below 1×).
 */
export function fitViewToCrop(
  crop: NormalizedCrop,
  base: Box,
  size: { width: number; height: number },
  fill: number
): ViewTransform {
  const cropW = crop.width * base.width;
  const cropH = crop.height * base.height;
  const zoom = clamp(
    Math.min((size.width * fill) / Math.max(12, cropW), (size.height * fill) / Math.max(12, cropH)),
    1,
    MAX_VIEW_ZOOM
  );
  const panX = -(crop.x + crop.width / 2 - 0.5) * base.width * zoom;
  const panY = -(crop.y + crop.height / 2 - 0.5) * base.height * zoom;
  return clampViewPan({ zoom, panX, panY }, base, size);
}
