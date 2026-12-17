/**
 * "Zuschnitt → Hilfe" (#299, #301, #314): Kanten-Magnet, Raster and Zoom, the short name pill
 * on the canvas, and the one-time hint "Tippen = Rahmen finden". Magnet, Raster and the hint are
 * kept on the phone; Zoom stays across the crop sub-tabs and ends when Zoom is tapped again or
 * another editor tab opens.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';

export type CropHelpKey = 'magnet' | 'grid' | 'zoom';

const KEYS = { magnet: 'cropMagnet', grid: 'cropGrid', hint: 'cropTapHintSeen' } as const;
const NAMES: Record<CropHelpKey, [string, string]> = {
  magnet: ['Kanten-Magnet an', 'Kanten-Magnet aus'],
  grid: ['Raster an', 'Raster aus'],
  zoom: ['Zoom auf den Rahmen', 'Ganzes Bild'],
};
/** How long the name pill stays on the canvas. */
const FLASH_MS = 1400;

const readFlag = (raw: string | null, fallback: boolean) => (raw == null ? fallback : raw === '1');

export function useCropHelp(active: boolean) {
  const [magnet, setMagnet] = useState(true);
  const [grid, setGrid] = useState(true);
  const [zoom, setZoom] = useState(false);
  const [hintSeen, setHintSeen] = useState(true);
  const [flash, setFlash] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([KEYS.magnet, KEYS.grid, KEYS.hint].map((k) => WaStickerBridge.getAppValue(k).catch(() => null)))
      .then(([m, g, h]) => {
        if (!alive) return;
        setMagnet(readFlag(m ?? null, true));
        setGrid(readFlag(g ?? null, true));
        setHintSeen(readFlag(h ?? null, false));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  // Leaving the crop tab ends Zoom (#314: switching its sub-tabs keeps it).
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) {
    setWasActive(active);
    if (!active) setZoom(false);
  }

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const show = useCallback((label: string) => {
    if (timer.current) clearTimeout(timer.current);
    setFlash(label);
    timer.current = setTimeout(() => setFlash(null), FLASH_MS);
  }, []);

  const toggle = (key: CropHelpKey) => {
    const now = { magnet, grid, zoom }[key];
    const next = !now;
    show(NAMES[key][next ? 0 : 1]);
    if (key === 'magnet') {
      setMagnet(next);
      WaStickerBridge.setAppValue(KEYS.magnet, next ? '1' : '0').catch(() => undefined);
    } else if (key === 'grid') {
      setGrid(next);
      WaStickerBridge.setAppValue(KEYS.grid, next ? '1' : '0').catch(() => undefined);
    } else {
      setZoom(next);
    }
  };

  /** The first tap into the picture: the hint goes away for good. */
  const tapped = useCallback(() => {
    setHintSeen((seen) => {
      if (!seen) WaStickerBridge.setAppValue(KEYS.hint, '1').catch(() => undefined);
      return true;
    });
  }, []);

  return { magnet, grid, zoom, flash, hintSeen, toggle, tapped };
}

export type CropHelp = ReturnType<typeof useCropHelp>;
