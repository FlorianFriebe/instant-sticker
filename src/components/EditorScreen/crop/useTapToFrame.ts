import { useEffect, useRef, useState } from 'react';
import { haptic } from '../../../motion';
import { insetDetectedCrop } from './detectInset';
import { WaStickerBridge } from '../../../native/waSticker';
import type { LoadedMedia, NormalizedCrop } from '../../../types';

type TapState = 'hint' | 'busy' | 'none' | 'idle';

const LABEL: Record<TapState, string | null> = {
  hint: 'Tippe aufs GIF oder Bild, um den Rahmen zu finden',
  busy: 'Rahmen wird gesucht …',
  none: 'Kein Rahmen gefunden, bitte von Hand ziehen',
  idle: null,
};

/** How long "Kein Rahmen gefunden" stays on the canvas. */
const NONE_MS = 2200;

/**
 * "Tippe aufs GIF" in the crop tab: a tap on the picture asks native code for the
 * frame around that point and puts the crop there (still adjustable by hand).
 * Returns the tap handler and the label for the canvas pill (null = no pill).
 */
export function useTapToFrame(
  media: LoadedMedia,
  atMs: number,
  applyCrop: (crop: NormalizedCrop) => void
): { onTapPoint: (x: number, y: number) => void; label: string | null } {
  const [state, setState] = useState<TapState>('hint');
  const busy = useRef(false);

  useEffect(() => {
    if (state !== 'none') return;
    const t = setTimeout(() => setState('idle'), NONE_MS);
    return () => clearTimeout(t);
  }, [state]);

  const onTapPoint = (x: number, y: number) => {
    if (busy.current) return;
    busy.current = true;
    setState('busy');
    WaStickerBridge.detectCropAtPoint(media.uri, media.kind, x, y, atMs)
      .then((res) => {
        if (!res) {
          setState('none');
          return;
        }
        haptic('snap');
        applyCrop(insetDetectedCrop(res, media.width, media.height));
        setState('idle');
      })
      // Outside Android the bridge throws; then there is simply no frame.
      .catch(() => setState('none'))
      .finally(() => {
        busy.current = false;
      });
  };

  return { onTapPoint, label: LABEL[state] };
}
