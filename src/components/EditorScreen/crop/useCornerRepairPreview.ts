/**
 * Debounced native corner-fill previews (#316): the filled picture while the fill is shown, and
 * in the crop tab what the detection found (empty corners, side strips, "Rand" colour).
 */
import { useEffect, useState } from 'react';
import type { CornerFill, CornerFillPreview, LoadedMedia, NormalizedCrop } from '../../../types';
import { WaStickerBridge } from '../../../native/waSticker';

export interface CornerFound {
  corners: number;
  sides: boolean;
  edgeColor: string;
}

export function useCornerRepairPreview(
  media: LoadedMedia,
  crop: NormalizedCrop,
  fill: CornerFill,
  open: boolean,
  detect: boolean,
  atMs: number
) {
  const [result, setResult] = useState<{ imageKey: string; preview: CornerFillPreview } | null>(null);
  // A still shows its fill on the canvas; videos and GIFs only inside the window (one frame).
  const shown = open || (media.kind === 'static' && fill.mode !== 'off');
  const active = shown || detect;
  const imageKey = JSON.stringify({ uri: media.uri, kind: media.kind, atMs, crop });
  const key = JSON.stringify({ uri: media.uri, kind: media.kind, atMs, crop, fill });
  useEffect(() => {
    if (!active) return;
    let current = true;
    const request = JSON.parse(key) as { uri: string; kind: string; atMs: number; crop: NormalizedCrop; fill: CornerFill };
    const timer = setTimeout(() => {
      WaStickerBridge.previewCornerFill(request.uri, request.kind, request.atMs, request.crop, request.fill)
        .then((preview) => { if (current && preview) setResult({ imageKey, preview }); })
        .catch(() => {});
    }, 120);
    return () => { current = false; clearTimeout(timer); };
  }, [key, imageKey, active]);
  const fresh = active && result?.imageKey === imageKey ? result.preview : null;
  const found: CornerFound | null = fresh
    ? { corners: fresh.foundCorners ?? 0, sides: fresh.foundSides === true, edgeColor: fresh.edgeColor ?? '#FFFFFF' }
    : null;
  return { preview: shown ? fresh : null, found };
}
