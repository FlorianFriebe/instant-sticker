/** Tracks a looping GIF's source time and decodes the still chosen in the trim strip. */
import { useEffect, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import type { LoadedMedia } from '../../../types';

export function useGifTrimFrame(
  media: LoadedMedia,
  active: boolean,
  parkedMs: number | null,
  onProgress: (ms: number) => void,
): LoadedMedia | null {
  const { uri, kind, durationMs } = media;
  const [still, setStill] = useState<{ uri: string; atMs: number; picture: LoadedMedia } | null>(null);

  useEffect(() => {
    if (!active || kind !== 'gif' || parkedMs !== null || durationMs <= 0) return;
    const began = Date.now();
    onProgress(0);
    const interval = setInterval(() => onProgress((Date.now() - began) % durationMs), 100);
    return () => clearInterval(interval);
  }, [active, durationMs, kind, onProgress, parkedMs, uri]);

  useEffect(() => {
    if (!active || kind !== 'gif' || parkedMs === null) return;
    let current = true;
    WaStickerBridge.extractStillFrame(uri, 'gif', parkedMs)
      .then((picture) => { if (current) setStill({ uri, atMs: parkedMs, picture }); })
      .catch(() => undefined);
    return () => { current = false; };
  }, [active, kind, parkedMs, uri]);

  return active && kind === 'gif' && still?.uri === uri && still.atMs === parkedMs ? still.picture : null;
}
