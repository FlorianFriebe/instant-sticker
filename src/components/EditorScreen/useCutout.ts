import { useState } from 'react';
import { WaStickerBridge } from '../../native/waSticker';
import type { LoadedMedia, NormalizedCrop, SubjectCutoutResult } from '../../types';

export type CutoutStatus = 'idle' | 'loading' | 'ready' | 'error';

/**
 * "Freistellen": runs ML Kit subject segmentation once per media, keeps the
 * cut-out PNG and whether it is used, plus the outline toggle and "Vorher" peek.
 */
export function useCutout(media: LoadedMedia, onSubjectCrop: (crop: NormalizedCrop) => void) {
  const [result, setResult] = useState<SubjectCutoutResult | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState<CutoutStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [outline, setOutline] = useState(true);
  const [showOriginal, setShowOriginal] = useState(false);

  const available = media.kind === 'static';

  const enable = async () => {
    if (result) {
      setEnabled(true);
      return;
    }
    setStatus('loading');
    setError(null);
    try {
      const res = await WaStickerBridge.segmentSubject(media.uri);
      setResult(res);
      setEnabled(true);
      setStatus('ready');
      if (
        res.subjectX !== undefined &&
        res.subjectY !== undefined &&
        res.subjectWidth !== undefined &&
        res.subjectHeight !== undefined
      ) {
        onSubjectCrop({
          x: res.subjectX,
          y: res.subjectY,
          width: res.subjectWidth,
          height: res.subjectHeight,
        });
      }
    } catch (e) {
      setStatus('error');
      setError(e instanceof Error ? e.message : 'Freistellen hat nicht geklappt.');
    }
  };

  const setActive = (on: boolean) => {
    if (on) void enable();
    else setEnabled(false);
  };

  const activeUri = available && enabled && result ? result.cutoutUri : null;

  return {
    available,
    active: activeUri !== null,
    activeUri,
    status,
    error,
    setActive,
    outline,
    setOutline,
    showOriginal,
    setShowOriginal,
  };
}

export type CutoutState = ReturnType<typeof useCutout>;
