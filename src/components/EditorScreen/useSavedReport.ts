/** Tells the app when a finished sticker is on screen, so its pack page can be prepared underneath (#427). */
import { useEffect, useRef } from 'react';
import { Motion } from '../../theme';
import type { CreateStickerResult } from '../../types';

/** Reports after the dot matrix has cleared: laying out the pages must not disturb that motion. */
export function useSavedReport(
  result: CreateStickerResult | null,
  onSaved: (result: CreateStickerResult | null) => void
) {
  const report = useRef(onSaved);
  useEffect(() => {
    report.current = onSaved;
  });
  useEffect(() => {
    if (!result) {
      report.current(null);
      return;
    }
    const timer = setTimeout(() => report.current(result), Motion.dotWaveClearMs);
    return () => clearTimeout(timer);
  }, [result]);
}
