import { useState, type SetStateAction } from 'react';
import type { EditorDraftSettings, FrameCutoutOptions, LookSettings, PaintStroke } from '../../../types';
import { NEUTRAL_LOOK } from '../../../look/lookMath';
import { PEN_RULER } from '../editorOptions';
import type { LookTab } from './LookTools';
import type { LayerTab } from '../text/LayerTools';
import { strokeSelectionAfterRemove } from '../text/elementList';
import { eraseArea, strokesHitBy, type EraserMode } from './eraseMath';
import type { PenBrush, PenShape } from './penShapeMath';

/** State of "Look", "Text → Stift" and "Freistellen" for videos: colour look, lines, pen, per-frame cut-out. */
export function useLookAndPaint(restored?: EditorDraftSettings) {
  const [look, setLook] = useState<LookSettings>(restored?.style.look ?? NEUTRAL_LOOK);
  const [lookTab, setLookTab] = useState<LookTab>('filter');
  const [strokes, setStrokes] = useState<PaintStroke[]>(restored?.style.strokes ?? []);
  /** Line picked in the element strip (highlighted on the canvas, × deletes it). */
  const [selectedStroke, setSelectedStroke] = useState<number | null>(null);
  /** Sub-tab of "Text": Text, Stift or Sticker. */
  const [layerTab, setLayerTab] = useState<LayerTab>('text');
  const [penColor, setPenColor] = useState('#FF6117');
  /** Pen width in dp on screen. */
  const [penSize, setPenSize] = useState(PEN_RULER.reset);
  /** "Radierer": null = the pen draws; 'stroke' takes whole lines, 'area' rubs out where it goes. */
  const [eraser, setEraser] = useState<EraserMode | null>(null);
  /** Eraser width in dp on screen (the same "Dicke" ruler sets it while erasing). */
  const [eraserSize, setEraserSize] = useState(PEN_RULER.reset * 2);
  /** S6 (#278): pen or marker, and freehand or a circle / rectangle for the next lines. */
  const [penBrush, setPenBrush] = useState<PenBrush>('pen');
  const [penShape, setPenShape] = useState<PenShape>('free');
  /** "Freistellen" on a video or GIF: every frame is cut out when saving. */
  const [frameCutout, setFrameCutout] = useState(restored?.frameCutout ?? false);
  const [frameCutoutOptions, setFrameCutoutOptions] = useState<FrameCutoutOptions>(
    restored?.style.frameCutoutOptions ?? { accuracy: restored?.frameCutout ? 'precise' : 'fast', area: 'crop' }
  );
  const [frameOutlinePx, setFrameOutlinePx] = useState(restored?.frameOutlinePx ?? 0);
  const [frameOutlineColor, setFrameOutlineColor] = useState(restored?.frameOutlineColor ?? '#FFFFFF');
  /** Colour filled behind the cut-out subject of a video; null keeps it transparent. */
  const [frameBackground, setFrameBackground] = useState<string | null>(
    restored?.frameBackground ?? null
  );

  return {
    look,
    setLook,
    updateLook: (patch: Partial<LookSettings>) => setLook((prev) => ({ ...prev, ...patch })),
    lookTab,
    setLookTab,
    strokes,
    /** A whole new list (undo, redo) drops the line selection; a mapping (turning) keeps it. */
    setStrokes: (next: SetStateAction<PaintStroke[]>) => {
      setStrokes(next);
      if (typeof next !== 'function') setSelectedStroke(null);
    },
    addStroke: (s: PaintStroke) => setStrokes((prev) => [...prev, s]),
    removeLastStroke: () => {
      setSelectedStroke((cur) => strokeSelectionAfterRemove(cur, strokes.length - 1));
      setStrokes((prev) => prev.slice(0, -1));
    },
    removeStroke: (index: number) => {
      setSelectedStroke((cur) => strokeSelectionAfterRemove(cur, index));
      setStrokes((prev) => prev.filter((_, i) => i !== index));
    },
    clearStrokes: () => {
      setSelectedStroke(null);
      setStrokes([]);
    },
    selectedStroke,
    setSelectedStroke,
    layerTab,
    setLayerTab,
    penColor,
    /** Picking a colour draws again. */
    setPenColor: (hex: string) => {
      setPenColor(hex);
      setEraser(null);
    },
    eraser,
    setEraser,
    penBrush,
    /** Picking a brush draws again. */
    setPenBrush: (b: PenBrush) => {
      setPenBrush(b);
      setEraser(null);
    },
    penShape,
    /** Tap a shape, tap it again for freehand; either way the pen draws again. */
    togglePenShape: (shape: Exclude<PenShape, 'free'>) => {
      setPenShape((cur) => (cur === shape ? 'free' : shape));
      setEraser(null);
    },
    eraserSize,
    setEraserSize,
    /** One eraser stroke; `aspect` = width / height of the picture. */
    eraseWith: (path: PaintStroke, aspect: number) => {
      setSelectedStroke(null);
      setStrokes((prev) => {
        if (eraser === 'area') return eraseArea(prev, path, aspect);
        const hit = new Set(strokesHitBy(prev, path, aspect));
        return hit.size === 0 ? prev : prev.filter((_, i) => !hit.has(i));
      });
    },
    penSize,
    setPenSize,
    frameCutout,
    setFrameCutout,
    frameCutoutOptions,
    updateFrameCutout: (patch: Partial<FrameCutoutOptions>) => setFrameCutoutOptions((current) => ({ ...current, ...patch })),
    frameOutlinePx,
    setFrameOutlinePx,
    frameOutlineColor,
    setFrameOutlineColor,
    frameBackground,
    setFrameBackground,
  };
}

