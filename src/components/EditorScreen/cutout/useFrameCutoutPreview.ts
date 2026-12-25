/** Loads the middle frame with the same cut-out area and accuracy as the animation renderer. */
import { useEffect, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import type { FrameCutoutOptions, LoadedMedia, NormalizedCrop } from '../../../types';
import { cutoutPreviewMs } from '../trim/trimMath';

/** One cut-out frame of a video or GIF: the still (shown faintly behind) and its cut-out PNG. */
export interface FramePreview {
  stillUri: string;
  cutoutUri: string;
  atMs: number;
  /** Middle of the subject (0..1): "Punkte" starts there. */
  center: { x: number; y: number };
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
  hold: boolean,
  options: FrameCutoutOptions,
  crop: NormalizedCrop
) {
  const animated = media.kind === 'gif' || media.kind === 'video';
  const atMs = cutoutPreviewMs(trimStartMs, trimEndMs);
  const [preview, setPreview] = useState<(FramePreview & { key: string }) | null>(null);
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);
  /** Frame being cut out right now: the canvas already shows and loads it. */
  const [stillUri, setStillUri] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const area = options.area === 'crop' ? crop : null;
  const key = JSON.stringify([media.uri, media.kind, atMs, options.accuracy, area, retry]);
  const current = preview?.key === key ? preview : null;
  const error = failure?.key === key ? failure.message : null;
  const done = current !== null || error !== null;
  const hasPreview = preview !== null;
  const accuracy = options.accuracy;

  useEffect(() => {
    if (!animated || !on || hold || done) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const still = await WaStickerBridge.extractStillFrame(media.uri, media.kind, atMs);
        if (!active) return;
        setStillUri(still.uri);
        const res = await WaStickerBridge.segmentSubject(still.uri, { accuracy, crop: area });
        if (active) {
          const { subjectX = 0, subjectY = 0, subjectWidth = 1, subjectHeight = 1 } = res;
          const center = { x: subjectX + subjectWidth / 2, y: subjectY + subjectHeight / 2 };
          setPreview({ stillUri: still.uri, cutoutUri: res.cutoutUri, atMs, center, key });
        }
      } catch (e: unknown) {
        if (active) setFailure({ key, message: e instanceof Error ? e.message : 'Freistellen hat nicht geklappt.' });
      }
    }, hasPreview ? SETTLE_MS : 0);
    return () => {
      clearTimeout(timer);
      active = false;
    };
  }, [animated, on, hold, done, key, hasPreview, media.uri, media.kind, atMs, area, accuracy]);

  return {
    preview: animated && on ? current : null,
    stillUri: animated && on ? stillUri : null,
    retry: () => { if (error !== null) setRetry((n) => n + 1); },
    working: animated && on && !hold && !done,
    error: animated && on ? error : null,
  };
}
