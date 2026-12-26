/**
 * "Freistellen" for photos: the subjects found by the phone, which of them stay, the pen strokes on
 * top, the edge settings, and the finished picture. Every step can be undone with the editor's arrows.
 */
import { useState } from 'react';
import { useNoticeTimeout } from '../../../app/noticeTime';
import type { BrushStroke, EditorDraftSettings, LoadedMedia, NormalizedCrop } from '../../../types';
import { BRUSH_RULER, CUTOUT_SMOOTH_RULER } from '../editorOptions';
import { allOf, boxOf, centerOf, hitSubject, roundedPoints, subjectsOf, toggled, type Point } from './cutoutMath';
import type { CutoutJob } from './cutoutQueue';
import { useCutoutEdge, type CutoutEdge } from './useCutoutEdge';
import { useCutoutPicture } from './useCutoutPicture';
import { useSubjectSearch } from './useSubjectSearch';

/** "Behalten" brings the photo back, "Entfernen" takes it away; null = taps pick subjects. */
export type PenMode = 'keep' | 'erase' | null;
/** "Form": a brush line, or a ring whose inside counts. */
export type PenShape = 'brush' | 'ring';
/** Ring: only the subject inside, or the whole area. */
export type RingKind = 'subject' | 'area';

/** What undo and redo bring back; strokes are numbers in the stroke log. */
export interface CutoutSnapshot extends CutoutEdge {
  /** The photo it belongs to; a turned photo starts again. */
  photo: string;
  on: boolean;
  chosen: number[];
  strokes: number[];
}

interface UseCutoutArgs {
  media: LoadedMedia;
  crop: NormalizedCrop;
  /** Moves the crop onto the kept subjects. */
  onSubjectCrop: (crop: NormalizedCrop) => void;
  restored?: EditorDraftSettings['cutout'];
  /** "Freistellen" is open: only then the subjects are searched, the recognition needs a lot of memory. */
  open: boolean;
}

const sameBox = (a: NormalizedCrop, b: NormalizedCrop) =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.width - b.width) + Math.abs(a.height - b.height) < 0.002;

export function useCutout({ media, crop, onSubjectCrop, restored, open }: UseCutoutArgs) {
  const available = media.kind === 'static';
  const search = useSubjectSearch(media.uri, open && available, restored?.mlResult ?? null);
  const { edge, setEdge, ...edgeSetters } = useCutoutEdge(restored);
  const subjects = subjectsOf(search.found);
  const [on, setOn] = useState(Boolean(restored?.method));
  const [chosen, setChosen] = useState<number[]>(
    () => restored?.chosen ?? (restored?.method === 'manual' ? [] : allOf(subjectsOf(restored?.mlResult ?? null)))
  );
  /** Every stroke of this session; undo only changes which numbers count. */
  const [log, setLog] = useState<BrushStroke[]>(restored?.strokes ?? []);
  const [strokes, setStrokes] = useState<number[]>(() => (restored?.strokes ?? []).map((_, i) => i));
  const [pen, setPen] = useState<PenMode>(null);
  const [shape, setShape] = useState<PenShape>('brush');
  const [ringKind, setRingKind] = useState<RingKind>('subject');
  const [brushSize, setBrushSize] = useState(BRUSH_RULER.reset);
  /** The size ruler moves: the canvas shows the pen. */
  const [sizing, setSizing] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  /** Crop set by the last cut: while the user has not changed it, it follows the kept subjects. */
  const [autoCrop, setAutoCrop] = useState<NormalizedCrop | null>(null);
  /** Crop from before the first cut, for "Von vorn anfangen". */
  const [cropBefore, setCropBefore] = useState<NormalizedCrop | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useNoticeTimeout(notice, () => setNotice(null), 'long');

  const everything = subjects.length > 0 && chosen.length === subjects.length;
  const untouched = everything && strokes.length === 0 && edge.smooth === CUTOUT_SMOOTH_RULER.reset;
  const job: CutoutJob | null = available && on
    ? {
        key: JSON.stringify([media.uri, chosen, strokes, edge.smooth]),
        recipe: {
          sourceUri: media.uri,
          layers: chosen.flatMap((i) => subjects[i] ?? []),
          strokes: strokes.flatMap((i) => log[i] ?? []),
          smooth: edge.smooth,
        },
        strokes,
        // Everything found and nothing changed: that picture came with the search.
        ready: untouched && search.found?.subjects?.length ? search.found.cutoutUri : null,
      }
    : null;
  const { picture, pending, clear, error, settled, markShown, finish } = useCutoutPicture(
    job,
    restored?.method && (restored.refinedUri ?? restored.mlResult)
      ? {
          key: '',
          uri: restored.refinedUri ?? restored.mlResult!.cutoutUri,
          strokes: restored.strokes.slice(0, restored.appliedCount).map((_, i) => i),
          full: false,
        }
      : null
  );

  const moveCrop = (box: NormalizedCrop) => {
    if (!on) setCropBefore(crop);
    setAutoCrop(box);
    onSubjectCrop(box);
  };
  const cropTo = (kept: number[], force: boolean) => {
    const box = boxOf(subjects, kept);
    if (!box || (!force && !(autoCrop && sameBox(crop, autoCrop)))) return;
    moveCrop(box);
  };

  const keep = (next: number[]) => {
    if (next.length === 0 && strokes.length === 0) {
      startOver();
      return;
    }
    setChosen(next);
    if (!on) setOn(true);
    cropTo(next, !on);
  };

  /** Back to the untouched photo ("Von vorn"); found subjects glow again. */
  const startOver = () => {
    if (on && cropBefore && autoCrop && sameBox(crop, autoCrop)) onSubjectCrop(cropBefore);
    putAway();
  };

  const putAway = () => {
    setAutoCrop(null);
    setOn(false);
    setStrokes([]);
    setChosen([]);
    setPen(null);
    clear();
  };

  /** The big button: keeps everything that was found, searching first if needed. */
  const cutAll = async () => {
    const all = subjectsOf(search.found ?? (await search.search()));
    if (all.length === 0) {
      if (on) setNotice('Kein Motiv erkannt');
      return;
    }
    setChosen(allOf(all));
    setPen(null);
    // Painted by hand before: the crop stays, it may hold more than the subject.
    const box = on ? null : boxOf(all, allOf(all));
    setOn(true);
    if (box) moveCrop(box);
    setNotice(all.length > 1 ? 'Motiv antippen: dazu oder weg' : 'Fehlt etwas? Male es mit „Behalten“ dazu');
  };

  /** A tap on the picture: takes the subject there in or out. */
  const tapAt = (p: Point) => {
    const hit = hitSubject(subjects, p);
    if (hit >= 0) keep(toggled(on ? chosen : [], hit));
    else if (!on && subjects.length > 0) setNotice('Hier ist kein Motiv. Tippe auf eine leuchtende Fläche');
  };

  // Nothing found: drawing a ring around the subject is the next best way, so it is ready to use.
  const ringOffered = search.state === 'none' && !on && pen === null;
  const activePen: PenMode = ringOffered ? 'keep' : pen;
  const activeShape: PenShape = ringOffered ? 'ring' : shape;

  const pickPen = (next: Exclude<PenMode, null>, withShape: PenShape = shape) => {
    const same = pen === next && withShape === shape && on;
    setShape(withShape);
    setPen(same ? null : next);
    setNotice(null);
    if (!on) {
      setChosen([]);
      setOn(true);
    }
  };

  const addStroke = (stroke: BrushStroke) => {
    setLog([...log, { ...stroke, points: roundedPoints(stroke.points) }]);
    setStrokes([...strokes, log.length]);
    if (!on) {
      setChosen([]);
      setOn(true);
      // The offered ring (nothing found) stays in the hand.
      setPen(activePen);
      setShape(activeShape);
    }
  };

  const activeUri = picture?.uri ?? null;

  const penHint =
    activePen === null
      ? null
      : activeShape === 'ring'
        ? activePen === 'keep' ? 'Kreise ein, was bleiben soll' : 'Kreise ein, was weg soll'
        : activePen === 'keep' ? 'Male über alles, was bleiben soll' : 'Male über alles, was weg soll';
  const hint = notice ?? (ringOffered
    ? 'Kein Motiv erkannt. Kreise ein, was bleiben soll'
    : on ? (strokes.length === 0 ? penHint : null) : search.state === 'found' ? 'Tippe an, was bleiben soll' : null);

  const snapshot: CutoutSnapshot = { ...edge, photo: media.uri, on, chosen, strokes };
  const draft: EditorDraftSettings['cutout'] = {
    ...edge,
    method: !on ? null : chosen.length === 0 ? 'manual' : strokes.length > 0 ? 'adjust' : 'auto',
    mlResult: search.found,
    refinedUri: activeUri,
    strokes: strokes.flatMap((i) => log[i] ?? []),
    appliedCount: picture?.strokes.length ?? 0,
    chosen,
  };

  return {
    ...edge,
    ...edgeSetters,
    draft,
    snapshot,
    /** Undo and redo. */
    restore: (v: CutoutSnapshot) => {
      const { photo, on: wasOn, chosen: nextChosen, strokes: nextStrokes, ...nextEdge } = v;
      setEdge(nextEdge);
      // Subjects of a photo that was turned since then are gone.
      const nextOn = wasOn && photo === media.uri && nextChosen.every((i) => i < subjects.length);
      if (!nextOn) {
        putAway();
        return;
      }
      setChosen(nextChosen);
      setStrokes(nextStrokes);
      setOn(true);
    },
    available,
    on,
    subjects,
    /** Outer lines of the subjects, glowing until something is cut out. */
    glow: subjects.map((m) => m.contour).filter((c) => c.length > 0),
    chosen,
    searchState: search.state,
    search: search.search,
    cutAll,
    toggleSubject: (i: number) => keep(toggled(on ? chosen : [], i)),
    tapAt,
    startOver,
    /** The photo changed (turned, other frame): everything starts again. */
    reset: () => {
      putAway();
      search.forget();
      setCropBefore(null);
      setShowOriginal(false);
    },
    active: activeUri !== null,
    /** The pen is out but nothing is kept yet: the sticker would be empty, so it stays the whole photo. */
    empty: chosen.length === 0 && strokes.length === 0,
    activeUri,
    error: error ?? (search.state === 'failed' ? search.message : null),
    hint,
    /** Where "Punkte" starts; null when nothing was recognised (painted by hand). */
    revealFrom: centerOf(boxOf(subjects, chosen)),
    showOriginal,
    setShowOriginal,
    pen: activePen,
    pickPen,
    shape: activeShape,
    /** Without a pen in hand, choosing a shape takes "Behalten". */
    setShape: (next: PenShape) => {
      if (pen === null) pickPen('keep', next);
      else setShape(next);
    },
    putPenDown: () => setPen(null),
    ringKind,
    setRingKind,
    brushSize,
    setBrushSize,
    sizing,
    setSizing,
    pendingStrokes: pending.flatMap((i) => log[i] ?? []),
    addStroke,
    markShown,
    settled,
    finish,
  };
}

export type CutoutState = ReturnType<typeof useCutout>;
