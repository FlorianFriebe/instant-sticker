import { useState } from 'react';
import type { LookSettings, PaintStroke } from '../../../types';
import { NEUTRAL_LOOK } from '../../../look/lookMath';
import { PEN_RULER } from '../editorOptions';
import type { LookTab } from './LookTools';
import type { LayerTab } from '../text/LayerTools';

/** State of "Look", "Text → Stift" and "Freistellen" for videos: colour look, lines, pen, per-frame cut-out. */
export function useLookAndPaint() {
  const [look, setLook] = useState<LookSettings>(NEUTRAL_LOOK);
  const [lookTab, setLookTab] = useState<LookTab>('filter');
  const [strokes, setStrokes] = useState<PaintStroke[]>([]);
  /** Sub-tab of "Text": Text, Stift or Sticker. */
  const [layerTab, setLayerTab] = useState<LayerTab>('text');
  const [penColor, setPenColor] = useState('#FF6117');
  /** Pen width in dp on screen. */
  const [penSize, setPenSize] = useState(PEN_RULER.reset);
  /** "Freistellen" on a video or GIF: every frame is cut out when saving. */
  const [frameCutout, setFrameCutout] = useState(false);
  const [frameOutlinePx, setFrameOutlinePx] = useState(0);
  const [frameOutlineColor, setFrameOutlineColor] = useState('#FFFFFF');
  /** Colour filled behind the cut-out subject of a video; null keeps it transparent. */
  const [frameBackground, setFrameBackground] = useState<string | null>(null);

  return {
    look,
    setLook,
    updateLook: (patch: Partial<LookSettings>) => setLook((prev) => ({ ...prev, ...patch })),
    lookTab,
    setLookTab,
    strokes,
    setStrokes,
    addStroke: (s: PaintStroke) => setStrokes((prev) => [...prev, s]),
    removeLastStroke: () => setStrokes((prev) => prev.slice(0, -1)),
    clearStrokes: () => setStrokes([]),
    layerTab,
    setLayerTab,
    penColor,
    setPenColor,
    penSize,
    setPenSize,
    frameCutout,
    setFrameCutout,
    frameOutlinePx,
    setFrameOutlinePx,
    frameOutlineColor,
    setFrameOutlineColor,
    frameBackground,
    setFrameBackground,
  };
}

