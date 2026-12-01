import { useRef, useState } from 'react';
import { WaStickerBridge } from '../../native/waSticker';
import type { BrushStroke, LoadedMedia, NormalizedCrop, SubjectCutoutResult } from '../../types';

export type CutoutStatus = 'idle' | 'loading' | 'ready' | 'error';
/** "Auto" keeps the ML result; "keep"/"erase" turn the canvas into a brush. */
export type CutoutTool = 'auto' | 'keep' | 'erase';

export const BRUSH_MIN = 8;
export const BRUSH_MAX = 60;
const BRUSH_DEFAULT = 22;

/**
 * "Freistellen": runs ML Kit subject segmentation once per media, keeps the
 * cut-out PNG and whether it is used, brush corrections, the outline toggle
 * and the "Vorher" peek.
 */
export function useCutout(media: LoadedMedia, onSubjectCrop: (crop: NormalizedCrop) => void) {
  const [result, setResult] = useState<SubjectCutoutResult | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState<CutoutStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [outline, setOutline] = useState(true);
  const [showOriginal, setShowOriginal] = useState(false);
  const [tool, setTool] = useState<CutoutTool>('auto');
  const [brushSize, setBrushSize] = useState(BRUSH_DEFAULT);
  const [strokes, setStrokes] = useState<BrushStroke[]>([]);
  /** Strokes already baked into `refinedUri`. */
  const [appliedCount, setAppliedCount] = useState(0);
  const [refinedUri, setRefinedUri] = useState<string | null>(null);
  const refineRequest = useRef(0);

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
    else {
      setEnabled(false);
      setTool('auto');
    }
  };

  /** Bakes `list` into a new PNG; only the newest request wins. */
  const refine = async (list: BrushStroke[]) => {
    if (!result) return;
    const id = ++refineRequest.current;
    if (list.length === 0) {
      setRefinedUri(null);
      setAppliedCount(0);
      return;
    }
    try {
      const uri = await WaStickerBridge.refineCutout(media.uri, result.cutoutUri, list);
      if (id !== refineRequest.current) return;
      setRefinedUri(uri);
      setAppliedCount(list.length);
      setError(null);
    } catch (e) {
      if (id !== refineRequest.current) return;
      setError(e instanceof Error ? e.message : 'Pinsel konnte nicht angewendet werden.');
    }
  };

  const addStroke = (stroke: BrushStroke) => {
    const next = [...strokes, stroke];
    setStrokes(next);
    void refine(next);
  };

  const undoStroke = () => {
    const next = strokes.slice(0, -1);
    setStrokes(next);
    setAppliedCount((n) => Math.min(n, next.length));
    void refine(next);
  };

  const resetStrokes = () => {
    setStrokes([]);
    void refine([]);
  };

  const activeUri =
    available && enabled && result ? refinedUri ?? result.cutoutUri : null;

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
    tool,
    setTool,
    /** Canvas acts as a brush (cut-out on and "Behalten"/"Entfernen" picked). */
    brushing: activeUri !== null && tool !== 'auto',
    brushSize,
    setBrushSize,
    strokes,
    pendingStrokes: strokes.slice(appliedCount),
    addStroke,
    undoStroke,
    resetStrokes,
  };
}

export type CutoutState = ReturnType<typeof useCutout>;
