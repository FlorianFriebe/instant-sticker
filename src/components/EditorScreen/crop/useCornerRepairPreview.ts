/** Debounces native repair previews while an editor user adjusts corner settings or the crop. */
import { useEffect, useState } from 'react';
import type { CornerFill, CornerFillPreview, LoadedMedia, NormalizedCrop } from '../../../types';
import { WaStickerBridge } from '../../../native/waSticker';

export function useCornerRepairPreview(media: LoadedMedia, crop: NormalizedCrop, fill: CornerFill, open: boolean, atMs: number) {
  const [result, setResult] = useState<{ imageKey: string; preview: CornerFillPreview } | null>(null);
  const active = open || (media.kind === 'static' && fill.mode !== 'off');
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
  return active && result?.imageKey === imageKey ? result.preview : null;
}
