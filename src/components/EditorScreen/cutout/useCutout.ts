import { useRef, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import type { BrushStroke, LoadedMedia, NormalizedCrop, SubjectCutoutResult } from '../../../types';
import { toggledMethod } from './cutoutMath';
import { BRUSH_RULER, CUTOUT_BACKDROP_RULER, CUTOUT_OUTLINE_RULER } from '../editorOptions';

export type CutoutStatus = 'idle' | 'loading' | 'ready' | 'error';
/**
 * How the subject is found: "auto" keeps the ML result, "adjust" starts from it
 * with the brush, "manual" starts empty and the subject is painted in.
 */
export type CutoutMethod = 'auto' | 'adjust' | 'manual';
/** Brush on the canvas: paint the original back in, or clear it. */
export type BrushTool = 'keep' | 'erase' | 'lasso';
/** "Kreis": find the subject inside the ring, or keep the whole area. */
export type LassoKind = 'subject' | 'area';
/** Preview tiles of the empty "Freistellen" tab: subject only, with white outline, on white. */
export type CutoutPreset = 'subject' | 'outline' | 'white';

/**
 * "Freistellen": runs ML Kit subject segmentation once per media (or starts
 * from an empty cut-out for "Selbst"), brush corrections, the outline around the
 * subject and how the removed background shows in the editor.
 */
export function useCutout(media: LoadedMedia, onSubjectCrop: (crop: NormalizedCrop) => void) {
  const [mlResult, setMlResult] = useState<SubjectCutoutResult | null>(null);
  const [blankResult, setBlankResult] = useState<SubjectCutoutResult | null>(null);
  const [method, setMethodState] = useState<CutoutMethod | null>(null);
  const [status, setStatus] = useState<CutoutStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  /** Outline around the subject in px on the 512 sticker; 0 = none. */
  const [outlinePx, setOutlinePx] = useState(CUTOUT_OUTLINE_RULER.reset);
  const [outlineColor, setOutlineColor] = useState('#FFFFFF');
  /** Editor only: how visible the removed background is (0..1) and its tint (null = none). */
  const [backdropOpacity, setBackdropOpacity] = useState(CUTOUT_BACKDROP_RULER.reset / 100);
  const [backdropTint, setBackdropTint] = useState<string | null>('#111111');
  /** The background goes into the sticker too (a filled colour behind the subject). */
  const [backdropInSticker, setBackdropInStickerState] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [brushTool, setBrushTool] = useState<BrushTool>('keep');
  const [lassoKind, setLassoKind] = useState<LassoKind>('subject');
  const [brushSize, setBrushSize] = useState(BRUSH_RULER.reset);
  const [strokes, setStrokes] = useState<BrushStroke[]>([]);
  /** Strokes already baked into `refinedUri`. */
  const [appliedCount, setAppliedCount] = useState(0);
  const [refinedUri, setRefinedUri] = useState<string | null>(null);
  const refineRequest = useRef(0);
  const strokesBase = useRef<'ml' | 'blank' | null>(null);
  /** Running or finished segmentation, shared by the silent preview and "Auto". */
  const mlRun = useRef<Promise<SubjectCutoutResult> | null>(null);
  /** The crop moves onto the subject once, when the cut-out is first used (not for the preview). */
  const subjectCropped = useRef(false);
  /** The quiet preview failed once; "Auto" still tries again and shows the error. */
  const previewFailed = useRef(false);

  const available = media.kind === 'static';
  const base = method === 'manual' ? blankResult : method ? mlResult : null;

  const fail = (e: unknown, fallback: string) => {
    setStatus('error');
    setError(e instanceof Error ? e.message : fallback);
  };

  /** Segments once; later calls get the same result. */
  const segment = (): Promise<SubjectCutoutResult> => {
    if (!mlRun.current) {
      const run = WaStickerBridge.segmentSubject(media.uri);
      mlRun.current = run;
      run.then(
        (res) => {
          if (mlRun.current === run) setMlResult(res);
        },
        () => {
          if (mlRun.current === run) mlRun.current = null;
        }
      );
    }
    return mlRun.current;
  };

  const cropToSubject = (res: SubjectCutoutResult) => {
    if (subjectCropped.current) return;
    subjectCropped.current = true;
    if (
      res.subjectX !== undefined &&
      res.subjectY !== undefined &&
      res.subjectWidth !== undefined &&
      res.subjectHeight !== undefined
    ) {
      onSubjectCrop({ x: res.subjectX, y: res.subjectY, width: res.subjectWidth, height: res.subjectHeight });
    }
  };

  const loadMl = async (): Promise<boolean> => {
    if (mlResult) {
      cropToSubject(mlResult);
      return true;
    }
    setStatus('loading');
    setError(null);
    try {
      const res = await segment();
      setMlResult(res);
      setStatus('ready');
      cropToSubject(res);
      return true;
    } catch (e) {
      fail(e, 'Freistellen hat nicht geklappt.');
      return false;
    }
  };

  /** Empty tab: finds the subject quietly for the preview tiles (errors only hide them). */
  const preparePreview = () => {
    if (!available || mlResult || previewFailed.current) return;
    segment().catch(() => {
      previewFailed.current = true;
    });
  };

  /** A preview tile was tapped: "Auto" with the look of that tile. */
  const applyPreset = async (preset: CutoutPreset) => {
    const ok = method === 'auto' || method === 'adjust' ? true : await selectMethod('auto');
    if (ok === false) return;
    if (preset === 'white') {
      setOutlinePx(0);
      setBackdropInStickerState(true);
      setBackdropTint('#FFFFFF');
      setBackdropOpacity(1);
      return;
    }
    setBackdropInStickerState(false);
    if (preset === 'subject') {
      setOutlinePx(0);
    } else {
      setOutlineColor('#FFFFFF');
      setOutlinePx(CUTOUT_OUTLINE_RULER.reset);
    }
  };

  const loadBlank = async (): Promise<boolean> => {
    if (blankResult) return true;
    setStatus('loading');
    setError(null);
    try {
      setBlankResult(await WaStickerBridge.createBlankCutout(media.uri));
      setStatus('ready');
      return true;
    } catch (e) {
      fail(e, 'Freistellen hat nicht geklappt.');
      return false;
    }
  };

  const clearStrokes = () => {
    refineRequest.current += 1;
    setStrokes([]);
    setAppliedCount(0);
    setRefinedUri(null);
  };

  /** Picks a method; picking the active one again (or null) turns cutting out off. */
  const selectMethod = async (next: CutoutMethod | null): Promise<boolean> => {
    if (next === null || next === method) {
      setMethodState(null);
      return false;
    }
    // Brush strokes belong to their starting picture (ML result or empty). Turning the pen
    // off ("Auto + Stift" → "Auto") keeps what was painted.
    const startsEmpty = next === 'manual';
    const kind = startsEmpty ? 'blank' : 'ml';
    if (strokesBase.current !== kind) clearStrokes();
    strokesBase.current = kind;
    setBrushTool('keep');
    const ok = startsEmpty ? await loadBlank() : await loadMl();
    if (ok) setMethodState(next);
    return ok;
  };

  /** "Auto" and "Stift" are switched on and off on their own; both on = "adjust". */
  const toggleTool = (tool: 'auto' | 'pen') => selectMethod(toggledMethod(method, tool));

  /** Puts the background into the sticker; it then needs a colour. */
  const setBackdropInSticker = (on: boolean) => {
    setBackdropInStickerState(on);
    if (on && !backdropTint) setBackdropTint('#FFFFFF');
  };

  /** Bakes `list` into a new PNG; only the newest request wins. */
  const refine = async (list: BrushStroke[]) => {
    if (!base) return;
    const id = ++refineRequest.current;
    if (list.length === 0) {
      setRefinedUri(null);
      setAppliedCount(0);
      return;
    }
    try {
      const uri = await WaStickerBridge.refineCutout(media.uri, base.cutoutUri, list);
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

  /** Forgets every result, e.g. after the photo was turned. */
  const reset = () => {
    clearStrokes();
    strokesBase.current = null;
    mlRun.current = null;
    subjectCropped.current = false;
    previewFailed.current = false;
    setMlResult(null);
    setBlankResult(null);
    setMethodState(null);
    setStatus('idle');
    setError(null);
    setShowOriginal(false);
  };

  const activeUri = available && base ? refinedUri ?? base.cutoutUri : null;

  return {
    available,
    method,
    selectMethod,
    toggleTool,
    /** Picture before cutting out, for the "Original" tile. */
    sourceUri: media.uri,
    /** Cut-out subject for the preview tiles once segmentation finished (also before "Auto"). */
    previewUri: available ? mlResult?.cutoutUri ?? null : null,
    preparePreview,
    applyPreset,
    active: activeUri !== null,
    activeUri,
    status,
    error,
    outlinePx,
    setOutlinePx,
    outlineColor,
    setOutlineColor,
    backdropOpacity,
    setBackdropOpacity,
    backdropTint,
    setBackdropTint,
    backdropInSticker,
    setBackdropInSticker,
    showOriginal,
    setShowOriginal,
    brushTool,
    setBrushTool,
    lassoKind,
    setLassoKind,
    /** Canvas acts as a brush ("Auto + Pinsel" or "Selbst"). */
    brushing: activeUri !== null && method !== 'auto',
    brushSize,
    setBrushSize,
    strokes,
    pendingStrokes: strokes.slice(appliedCount),
    addStroke,
    undoStroke,
    reset,
  };
}

export type CutoutState = ReturnType<typeof useCutout>;
