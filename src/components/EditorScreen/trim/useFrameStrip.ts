/** Loads the frames of "Trimmen → Frames" while that tab is open; reloads shortly after the range changes. */
import { useEffect, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import type { StripFrame } from '../../../types';

/** Wait after a range change before reading the frames again (the handles may still move). */
const RELOAD_DELAY_MS = 350;

/** Frames of [startMs, endMs] (null while loading); empty when they cannot be read. */
export function useFrameStrip(
  uri: string,
  kind: string,
  startMs: number,
  endMs: number,
  active: boolean
): StripFrame[] | null {
  const key = `${uri}|${kind}|${startMs}|${endMs}`;
  const [loaded, setLoaded] = useState<{ key: string; frames: StripFrame[] } | null>(null);
  useEffect(() => {
    if (!active) return;
    let alive = true;
    const timer = setTimeout(() => {
      WaStickerBridge.getFrameStrip(uri, kind, startMs, endMs)
        .catch(() => [])
        .then((frames) => {
          if (alive) setLoaded({ key, frames });
        });
    }, RELOAD_DELAY_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [key, uri, kind, startMs, endMs, active]);
  // Frames of an older range are not shown: null (loading) until the new ones are read.
  return loaded?.key === key ? loaded.frames : null;
}
