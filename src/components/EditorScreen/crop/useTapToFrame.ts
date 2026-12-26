import { useRef, useState } from 'react';
import { useNoticeTimeout } from '../../../app/noticeTime';
import { haptic } from '../../../motion';
import { WaStickerBridge } from '../../../native/waSticker';
import type { LoadedMedia, NormalizedCrop } from '../../../types';

type TapState = 'hint' | 'busy' | 'none' | 'idle';

const LABEL: Record<TapState, string | null> = {
  // Shown once as `TapHintChip` at the top (#299), not as a pill at the bottom.
  hint: null,
  busy: 'Rahmen wird gesucht …',
  none: 'Kein Rahmen gefunden, bitte von Hand ziehen',
  idle: null,
};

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

  useNoticeTimeout(state === 'none', () => setState('idle'), 'long');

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
        applyCrop({ x: res.x, y: res.y, width: res.width, height: res.height });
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
