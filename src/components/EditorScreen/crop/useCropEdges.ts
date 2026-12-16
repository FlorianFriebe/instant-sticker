/** Loads edge candidates once for the current picture when free crop is opened. */
import { useEffect, useRef, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import type { CropEdgeLines, LoadedMedia } from '../../../types';

export function useCropEdges({ uri, kind }: LoadedMedia, enabled: boolean, atMs: number): CropEdgeLines | null {
  const [scan, setScan] = useState<{ uri: string; kind: string; lines: CropEdgeLines } | null>(null);
  const time = useRef(atMs);
  useEffect(() => { time.current = atMs; }, [atMs]);
  const current = scan?.uri === uri && scan.kind === kind ? scan.lines : null;
  useEffect(() => {
    if (!enabled || current) return;
    let active = true;
    WaStickerBridge.findCropEdges(uri, kind, Math.round(time.current)).then((lines) => {
      if (active) setScan({ uri, kind, lines });
    }).catch(() => {});
    return () => { active = false; };
  }, [enabled, uri, kind, current]);
  return enabled ? current : null;
}
