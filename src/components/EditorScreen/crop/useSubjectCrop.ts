/**
 * "Zuschnitt → Motiv" (#300): finds the subject (person, animal, thing) inside the current frame
 * with the same on-device recognition as "Freistellen" and puts the crop tightly around it.
 */
import { useEffect, useState } from 'react';
import { haptic } from '../../../motion';
import { WaStickerBridge } from '../../../native/waSticker';
import type { AspectLock, LoadedMedia, NormalizedCrop } from '../../../types';
import { subjectCrop } from './ratioMath';

type SubjectState = 'busy' | 'none' | null;

const LABEL: Record<Exclude<SubjectState, null>, string> = {
  busy: 'Motiv wird gesucht …',
  none: 'Kein Motiv gefunden',
};
/** How long "Kein Motiv gefunden" stays on the canvas. */
const NONE_MS = 2200;
/** A frame covering (almost) the whole picture is not passed on: the whole picture is searched. */
const WHOLE = 0.98;

/**
 * Subject box of `source` (normalized, small margin included), searched inside `area`.
 * GIFs and videos use the frame at `atMs`. Null when nothing was found or outside Android.
 */
async function findSubject(source: LoadedMedia, area: NormalizedCrop, atMs: number): Promise<NormalizedCrop | null> {
  const still = source.kind === 'static' ? source : await WaStickerBridge.extractStillFrame(source.uri, source.kind, atMs);
  const whole = area.width >= WHOLE && area.height >= WHOLE;
  const res = await WaStickerBridge.segmentSubject(still.uri, { accuracy: 'fast', crop: whole ? null : area });
  if (res.subjectX == null || res.subjectY == null || !res.subjectWidth || !res.subjectHeight) return null;
  return { x: res.subjectX, y: res.subjectY, width: res.subjectWidth, height: res.subjectHeight };
}

interface SubjectCropArgs {
  source: LoadedMedia;
  crop: NormalizedCrop;
  aspectLock: AspectLock;
  atMs: number;
  /** Starts a crop request; returns its number (a later request makes this one stale). */
  begin: () => number;
  isCurrent: (request: number) => boolean;
  apply: (crop: NormalizedCrop) => void;
}

export function useSubjectCrop({ source, crop, aspectLock, atMs, begin, isCurrent, apply }: SubjectCropArgs) {
  const [state, setState] = useState<SubjectState>(null);

  useEffect(() => {
    if (state !== 'none') return;
    const t = setTimeout(() => setState(null), NONE_MS);
    return () => clearTimeout(t);
  }, [state]);

  const run = () => {
    const request = begin();
    setState('busy');
    findSubject(source, crop, atMs)
      .then((box) => {
        if (!isCurrent(request)) {
          setState(null);
          return;
        }
        if (!box) {
          setState('none');
          return;
        }
        haptic('snap');
        apply(subjectCrop(box, aspectLock, source.width, source.height));
        setState(null);
      })
      // Outside Android (or without Play services) the bridge throws: no subject then.
      .catch(() => {
        setState(isCurrent(request) ? 'none' : null);
      });
  };

  return { run, label: state ? LABEL[state] : null };
}
