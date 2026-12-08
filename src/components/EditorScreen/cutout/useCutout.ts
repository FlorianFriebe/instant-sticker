import { useEffect, useRef, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import type { BrushStroke, LoadedMedia, NormalizedCrop, SubjectCutoutResult } from '../../../types';
import { toggledMethod } from './cutoutMath';
import { BRUSH_RULER, CUTOUT_BACKDROP_RULER, CUTOUT_OUTLINE_RULER, CUTOUT_SMOOTH_RULER } from '../editorOptions';

export type CutoutStatus = 'idle' | 'loading' | 'ready' | 'error';
/**
 * How the subject is found: "auto" keeps the ML result, "adjust" starts from it
 * with the brush, "manual" starts empty and the subject is painted in.
 */
export type CutoutMethod = 'auto' | 'adjust' | 'manual';
/** "Stift": a brush line, or a ring ("Kreis") whose inside is added or removed. */
export type PenKind = 'brush' | 'ring';
/** "Kreis": find the subject inside the ring, or keep the whole area. */
export type LassoKind = 'subject' | 'area';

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
  const [penKind, setPenKind] = useState<PenKind>('brush');
  /** The small +/- switch: the pen adds to the selection, or takes away. */
  const [penAdd, setPenAdd] = useState(true);
  /** "Rand → Glätte" 0..100: smooths the edge, never stair-stepped. */
  const [smooth, setSmoothState] = useState(CUTOUT_SMOOTH_RULER.reset);
  /** "Rand → Schnitt": the outline stops at the picture's edge (default) or runs along it. */
  const [clipAtEdge, setClipAtEdge] = useState(true);
  const smoothTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  const loadMl = async (): Promise<SubjectCutoutResult | null> => {
    if (mlResult) {
      cropToSubject(mlResult);
      return mlResult;
    }
    setStatus('loading');
    setError(null);
    try {
      const res = await segment();
      setMlResult(res);
      setStatus('ready');
      cropToSubject(res);
      return res;
    } catch (e) {
      fail(e, 'Freistellen hat nicht geklappt.');
      return null;
    }
  };

  /** Empty tab: finds the subject quietly for the preview tiles (errors only hide them). */
  const preparePreview = () => {
    if (!available || mlResult || previewFailed.current) return;
    segment().catch(() => {
      previewFailed.current = true;
    });
  };

  const loadBlank = async (): Promise<SubjectCutoutResult | null> => {
    if (blankResult) return blankResult;
    setStatus('loading');
    setError(null);
    try {
      const res = await WaStickerBridge.createBlankCutout(media.uri);
      setBlankResult(res);
      setStatus('ready');
      return res;
    } catch (e) {
      fail(e, 'Freistellen hat nicht geklappt.');
      return null;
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
    const keep = strokesBase.current === kind ? strokes : [];
    if (strokesBase.current !== kind) clearStrokes();
    strokesBase.current = kind;
    const res = startsEmpty ? await loadBlank() : await loadMl();
    if (!res) return false;
    setMethodState(next);
    // The starting picture gets its edge smoothed right away.
    void refine(keep, smooth, res.cutoutUri);
    return true;
  };

  /** "Auto" and "Stift" are switched on and off on their own; both on = "adjust". */
  const toggleTool = (tool: 'auto' | 'pen') => selectMethod(toggledMethod(method, tool));

  /** "Rand → Hintergrund": a colour filled behind the subject in the sticker, or null = transparent. */
  const setBackground = (hex: string | null) => {
    setBackdropInStickerState(hex !== null);
    if (hex) {
      setBackdropTint(hex);
      setBackdropOpacity(1);
    } else {
      setBackdropOpacity(CUTOUT_BACKDROP_RULER.reset / 100);
    }
  };

  /** Bakes `list` and the smoothing into a new PNG; only the newest request wins. */
  const refine = async (list: BrushStroke[], smoothing = smooth, baseUri = base?.cutoutUri) => {
    if (!baseUri) return;
    const id = ++refineRequest.current;
    try {
      const uri = await WaStickerBridge.refineCutout(media.uri, baseUri, list, smoothing);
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

  useEffect(
    () => () => {
      if (smoothTimer.current) clearTimeout(smoothTimer.current);
    },
    []
  );

  /** "Glätte": the ruler moves at once, the picture follows when the finger rests. */
  const setSmooth = (v: number) => {
    setSmoothState(v);
    if (smoothTimer.current) clearTimeout(smoothTimer.current);
    smoothTimer.current = setTimeout(() => void refine(strokes, v), SMOOTH_DELAY_MS);
  };

  /** "Auswahl löschen": every stroke goes and cutting out is off again. */
  const clearSelection = () => {
    clearStrokes();
    strokesBase.current = null;
    setMethodState(null);
  };

  /** Pinsel or Kreis: picking one switches the pen on, picking the active one again switches it off. */
  const pickPen = async (kind: PenKind) => {
    const penOn = method === 'adjust' || method === 'manual';
    if (penOn && kind === penKind) {
      await selectMethod(toggledMethod(method, 'pen'));
      return;
    }
    setPenKind(kind);
    if (!penOn) await selectMethod(toggledMethod(method, 'pen'));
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
    /** Finds the subject quietly while the tab is open, so "Motiv erkennen" is quick. */
    preparePreview,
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
    setBackground,
    smooth,
    setSmooth,
    clipAtEdge,
    setClipAtEdge,
    clearSelection,
    pickPen,
    showOriginal,
    setShowOriginal,
    penKind,
    penAdd,
    setPenAdd,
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

/** Pause after the last "Glätte" change before the edge is computed again. */
const SMOOTH_DELAY_MS = 250;
