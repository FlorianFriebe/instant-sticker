import { useEffect, useState } from 'react';
import { waStickerEmitter } from '../../native/waSticker';
import type { ExportProgressEvent } from '../../types';

/**
 * Latest "onExportProgress" event; null before the first one. Mount it only
 * while a sticker is being saved, so every save starts from null.
 */
export function useExportProgress(): ExportProgressEvent | null {
  const [progress, setProgress] = useState<ExportProgressEvent | null>(null);
  useEffect(() => {
    if (!waStickerEmitter) return;
    const sub = waStickerEmitter.addListener('onExportProgress', (e) => setProgress(e as ExportProgressEvent));
    return () => sub.remove();
  }, []);
  return progress;
}

/** Line under the preview spinner: only cutting out frames reports progress there. */
export function previewProgressText(p: ExportProgressEvent | null): string {
  if (p?.phase === 'cutout' && p.total > 0) {
    return `Hintergrund wird entfernt · Bild ${p.done} von ${p.total}\nJedes Bild einzeln, das dauert etwas.`;
  }
  return 'Vorschau wird erstellt …';
}
