import { useEffect, useRef, useState } from 'react';
import { usePinchGesture } from 'react-native-gesture-handler';
import { haptic } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import { columnsAfterPinch, GALLERY_COLUMNS, GALLERY_COLUMNS_KEY, parseColumns } from './galleryLayout';

const LABEL_MS = 1200;

/**
 * Number of gallery columns, changed with two fingers: together = more per row,
 * apart = bigger tiles. Snaps one column at a time and is kept for next time.
 */
export function useGalleryColumns() {
  const [columns, setColumns] = useState(GALLERY_COLUMNS);
  /** "4 pro Reihe", shown briefly while pinching. */
  const [label, setLabel] = useState<string | null>(null);
  const start = useRef(GALLERY_COLUMNS);
  const current = useRef(GALLERY_COLUMNS);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    WaStickerBridge.getAppValue(GALLERY_COLUMNS_KEY)
      .then((v) => {
        const n = parseColumns(v);
        current.current = n;
        setColumns(n);
      })
      .catch(() => undefined);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const show = (n: number) => {
    if (timer.current) clearTimeout(timer.current);
    setLabel(`${n} pro Reihe`);
    timer.current = setTimeout(() => setLabel(null), LABEL_MS);
  };

  const pinch = usePinchGesture({
    runOnJS: true,
    onActivate: () => {
      start.current = current.current;
    },
    onUpdate: (e) => {
      const next = columnsAfterPinch(start.current, e.scale);
      if (next === current.current) return;
      current.current = next;
      haptic('snap');
      setColumns(next);
      show(next);
    },
    onFinalize: () => {
      WaStickerBridge.setAppValue(GALLERY_COLUMNS_KEY, String(current.current)).catch(() => undefined);
    },
  });

  return { columns, label, pinch };
}
