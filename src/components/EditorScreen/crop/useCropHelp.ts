/**
 * "Zuschnitt → Hilfe" (#299, #301): Kanten-Magnet, Raster, Zoom and Vorschau, the short name pill
 * on the canvas, and the one-time hint "Tippen = Rahmen finden". Magnet, Raster and the hint are
 * kept on the phone; Zoom and Vorschau end when the sub-tab or the editor tab changes.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';

export type CropHelpKey = 'magnet' | 'grid' | 'zoom' | 'preview';

const KEYS = { magnet: 'cropMagnet', grid: 'cropGrid', hint: 'cropTapHintSeen' } as const;
const NAMES: Record<CropHelpKey, [string, string]> = {
  magnet: ['Kanten-Magnet an', 'Kanten-Magnet aus'],
  grid: ['Raster an', 'Raster aus'],
  zoom: ['Zoom auf den Rahmen', 'Ganzes Bild'],
  preview: ['Vorschau', 'Vorschau aus'],
};
/** How long the name pill stays on the canvas. */
const FLASH_MS = 1400;

const readFlag = (raw: string | null, fallback: boolean) => (raw == null ? fallback : raw === '1');

export function useCropHelp(active: boolean) {
  const [magnet, setMagnet] = useState(true);
  const [grid, setGrid] = useState(true);
  const [zoom, setZoom] = useState(false);
  const [preview, setPreview] = useState(false);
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

  // Leaving the sub-tab "Zuschnitt" (or the tab) ends Zoom and Vorschau.
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) {
    setWasActive(active);
    if (!active) {
      setZoom(false);
      setPreview(false);
    }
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
    const now = { magnet, grid, zoom, preview }[key];
    const next = !now;
    show(NAMES[key][next ? 0 : 1]);
    if (key === 'magnet') {
      setMagnet(next);
      WaStickerBridge.setAppValue(KEYS.magnet, next ? '1' : '0').catch(() => undefined);
    } else if (key === 'grid') {
      setGrid(next);
      WaStickerBridge.setAppValue(KEYS.grid, next ? '1' : '0').catch(() => undefined);
    } else if (key === 'zoom') {
      setZoom(next);
      if (next) setPreview(false);
    } else {
      setPreview(next);
      if (next) setZoom(false);
    }
  };

  /** The first tap into the picture: the hint goes away for good. */
  const tapped = useCallback(() => {
    setHintSeen((seen) => {
      if (!seen) WaStickerBridge.setAppValue(KEYS.hint, '1').catch(() => undefined);
      return true;
    });
  }, []);

  return { magnet, grid, zoom, preview, flash, hintSeen, toggle, tapped };
}

export type CropHelp = ReturnType<typeof useCropHelp>;
