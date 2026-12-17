/**
 * Glides the crop canvas view: to the crop outside the crop tab (it fills `FIT_FILL`), close to
 * the crop for "Zoom" (#301; again when the canvas changes size, #314), and back to the whole
 * picture when Zoom ends. Jumps when the phone's "Animationen entfernen" is on.
 */
import { useEffect, useRef, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import type { NormalizedCrop } from '../../types';
import { fitViewToCrop, type Box, type ViewTransform } from './cropMath';

/** Share of the canvas the crop fills after cropping. */
const FIT_FILL = 0.9;
/** "Zoom": the crop fills this share, so some surroundings stay visible. */
const ZOOM_FILL = 0.8;
const FIT_MS = 280;

interface ViewGlideArgs {
  viewTfRef: MutableRefObject<ViewTransform>;
  setViewTf: Dispatch<SetStateAction<ViewTransform>>;
  crop: NormalizedCrop;
  baseBox: Box;
  containerSize: { width: number; height: number };
  fitToCrop: boolean;
  zoomToCrop: boolean;
}

export function useViewGlide({ viewTfRef, setViewTf, crop, baseBox, containerSize, fitToCrop, zoomToCrop }: ViewGlideArgs) {
  const reduceMotion = useReducedMotion();
  const frame = useRef(0);
  const glideTo = (to: ViewTransform) => {
    cancelAnimationFrame(frame.current);
    const from = viewTfRef.current;
    const duration = reduceMotion ? 0 : FIT_MS;
    const startedAt = Date.now();
    const step = () => {
      const t = duration > 0 ? Math.min(1, (Date.now() - startedAt) / duration) : 1;
      const k = 1 - (1 - t) * (1 - t) * (1 - t);
      const next = {
        zoom: from.zoom + (to.zoom - from.zoom) * k,
        panX: from.panX + (to.panX - from.panX) * k,
        panY: from.panY + (to.panY - from.panY) * k,
      };
      viewTfRef.current = next;
      setViewTf(next);
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };
  const glide = useRef(glideTo);
  useEffect(() => {
    glide.current = glideTo;
  });
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const ready = baseBox.width > 0 && baseBox.height > 0;
  useEffect(() => {
    if (!fitToCrop || !ready) return;
    glide.current(fitViewToCrop(crop, baseBox, containerSize, FIT_FILL));
  }, [fitToCrop, ready, crop, baseBox, containerSize]);

  const latest = useRef({ crop, baseBox, containerSize });
  useEffect(() => {
    latest.current = { crop, baseBox, containerSize };
  });
  const wasHelped = useRef(false);
  // Zoom on/off, and while on: the sheet folding in or out resizes the canvas, so the same
  // framing is set again (the crop itself may change freely while zoomed).
  useEffect(() => {
    if (!ready || fitToCrop) return;
    const now = latest.current;
    if (zoomToCrop) glide.current(fitViewToCrop(now.crop, baseBox, containerSize, ZOOM_FILL));
    else if (wasHelped.current) glide.current({ zoom: 1, panX: 0, panY: 0 });
    wasHelped.current = zoomToCrop;
  }, [zoomToCrop, ready, fitToCrop, baseBox, containerSize]);
}
