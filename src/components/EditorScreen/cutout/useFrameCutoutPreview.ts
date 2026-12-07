import { useEffect, useRef, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import type { LoadedMedia } from '../../../types';
import { cutoutPreviewMs } from '../trim/trimMath';

export type FramePreviewStatus = 'idle' | 'loading' | 'ready' | 'error';

/** One cut-out frame of a video or GIF: the still (shown faintly behind) and its cut-out PNG. */
export interface FramePreview {
  stillUri: string;
  cutoutUri: string;
  atMs: number;
}

/** Wait after a trim change before cutting out the new middle frame. */
const SETTLE_MS = 500;

/**
 * "Freistellen" on a video or GIF, already in the editor: cuts out the middle frame of
 * the trimmed clip (ML Kit, on device), so the removed background shows on the canvas
 * before saving. The sticker itself still cuts out every frame when it is made.
 * Waits while "Trimmen" is open (`hold`) and runs again when the clip changes.
 */
export function useFrameCutoutPreview(
  media: LoadedMedia,
  on: boolean,
  trimStartMs: number,
  trimEndMs: number,
  hold: boolean
) {
  const animated = media.kind === 'gif' || media.kind === 'video';
  const atMs = cutoutPreviewMs(trimStartMs, trimEndMs);
  const [preview, setPreview] = useState<FramePreview | null>(null);
  const [status, setStatus] = useState<FramePreviewStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);
  const current = preview && preview.atMs === atMs ? preview : null;
  const done = current !== null;

  useEffect(() => {
    if (!animated || !on || hold || done) return;
    const id = ++request.current;
    // The first run starts at once; later ones wait until the trim handles settle.
    const delay = preview ? SETTLE_MS : 0;
    const timer = setTimeout(() => {
      setStatus('loading');
      setError(null);
      WaStickerBridge.extractStillFrame(media.uri, media.kind, atMs)
        .then(async (still) => {
          const res = await WaStickerBridge.segmentSubject(still.uri);
          if (id !== request.current) return;
          setPreview({ stillUri: still.uri, cutoutUri: res.cutoutUri, atMs });
          setStatus('ready');
        })
        .catch((e: unknown) => {
          if (id !== request.current) return;
          setStatus('error');
          setError(e instanceof Error ? e.message : 'Freistellen hat nicht geklappt.');
        });
    }, delay);
    return () => {
      clearTimeout(timer);
      request.current += 1;
    };
    // `preview` only decides the delay; a new result must not start another run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animated, on, hold, done, media.uri, media.kind, atMs]);

  const shown = animated && on ? current : null;
  return {
    /** Cut-out frame for the canvas, null while none fits the clip. */
    preview: shown,
    /** Working on a frame right now (the canvas shows the working pill). */
    working: animated && on && !hold && status === 'loading',
    error: animated && on && status === 'error' ? error : null,
  };
}
