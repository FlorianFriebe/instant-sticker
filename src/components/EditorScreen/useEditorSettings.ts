import { useEffect, useMemo, useRef, useState } from 'react';
import { useNoticeTimeout } from '../../app/noticeTime';
import { haptic } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import type {
  AspectLock,
  BorderKind,
  CurvePoint,
  EditorDraftSettings,
  LoadedMedia,
  NormalizedCrop,
  Playback,
  StickerStyleConfig,
  UnlockedCropMode,
} from '../../types';
import { fitCropToAspectLock } from '../CropCanvas';
import { useCutout } from './cutout/useCutout';
import { BORDER_RULER, borderStyleFor, DEFAULT_CUSTOM_ASPECT, type EditorMode } from './editorOptions';
import { LINE_STYLE, useMemeTexts } from './text/useMemeTexts';
import { flipVertical, turnCounterClockwise, mirror, mirrorCrop, turnClockwise, turnCropClockwise, type Orientation } from './crop/orientMath';
import { useEditorSource } from './useEditorSource';
import { useCornerFill } from './crop/useCornerFill';
import { useHorizon } from './crop/useHorizon';
import { useTilt } from './crop/useTilt';
import { useMyStyle } from './myStyle/useMyStyle';
import { styleTextPatch } from './myStyle/myStyle';
import { useEditHistory } from './useEditHistory';
import { useLookAndPaint } from './look/useLookAndPaint';
import { useFrameCutoutPreview } from './cutout/useFrameCutoutPreview';
import { hexWithAlpha } from './color/colorMath';
import type { CropTool } from './crop/CropTools';
import type { TextColorOpen } from './text/TextTools';
import { timeMap } from './trim/curveMath';
import type { FineHandle } from './trim/trimMath';
import { areaIndex, areasOf } from './crop/gifAreaMath';
import { useFrameEdits } from './trim/useFrameEdits';
import { useCornerRounding } from './crop/useCornerRounding';
import { useStartCorner } from './crop/useStartCorner';
import { useCropInset } from './crop/useCropInset';
import { useCropHelp } from './crop/useCropHelp';
import { useSubjectCrop } from './crop/useSubjectCrop';
import { withLegacyLines } from './text/lineMath';
import { useLineLayers } from './text/useLineLayers';

const MAX_RECENT_COLORS = 3;
const NO_POINTS: CurvePoint[] = [];
const NO_AREAS: NormalizedCrop[] = [];

/**
 * Everything the user edits on a sticker (crop, style, text, trim, speed),
 * plus smart auto-crop and timeline thumbnails loaded when the media opens.
 */
export function useEditorSettings(
  media: LoadedMedia,
  restored?: EditorDraftSettings,
  soundEdit = false,
  /** Volume points of the restored sound; they live here so undo covers them. */
  savedVolumePoints: CurvePoint[] = NO_POINTS
) {
  const restoredStyle = restored?.style;
  /** Picture being edited: turned copy, still frame, or `media` itself. */
  const pic = useEditorSource(media, restored?.picture);
  const source = pic.source;
  const isAnimated = source.kind === 'gif' || source.kind === 'video';
  const openedAnimated = media.kind === 'gif' || media.kind === 'video';

  const textOnly = media.textOnly === true;
  const keepPicture = soundEdit && !restored;
  const [mode, setMode] = useState<EditorMode>(soundEdit && !textOnly ? (isAnimated ? 'trim' : 'sound') : restored?.mode ?? (textOnly ? 'text' : 'crop'));
  /** Open tool of "Zuschnitt" and sub-tab of "Text", kept when switching tabs. */
  const [cropTool, setCropTool] = useState<CropTool>('format');
  /** "Text": which colour drop button (Text / Kontur) is open. */
  const [textColorOpen, setTextColorOpen] = useState<TextColorOpen>(null);
  const [aspectLock, setAspectLock] = useState<AspectLock>(restored?.aspectLock ?? (textOnly ? '1:1' : 'free'));
  const [unlockedCropMode, setUnlockedCropMode] = useState<UnlockedCropMode>(restored?.unlockedCropMode ?? 'auto');
  const cropRequest = useRef(0);
  const { crop, setCrop, inset: cropInset } = useCropInset(
    restoredStyle?.crop ?? ((textOnly || keepPicture) ? { x: 0, y: 0, width: 1, height: 1 } : { x: 0.03, y: 0.09, width: 0.94, height: 0.79 }),
    source.width,
    source.height,
    aspectLock !== 'free'
  );
  const [autoDetectedTikTok, setAutoDetectedTikTok] = useState(false);
  /** Moving areas of a recording that may be the GIF, best first (#462). */
  const [gifAreas, setGifAreas] = useState<NormalizedCrop[]>(NO_AREAS);
  const [cropNotice, setCropNotice] = useState<number | null>(null);
  /** Undo history starts once the first auto crop has landed. */
  const [autoCropDone, setAutoCropDone] = useState(textOnly || keepPicture || Boolean(restored));

  const rounding = useCornerRounding(restoredStyle?.cornerRadiusRatio ?? (textOnly || keepPicture ? 0 : 0.105), restoredStyle?.cornerRadii);
  const cornerRadiusRatio = rounding.ratio;
  const setCornerRadiusRatio = rounding.setUniform;
  useStartCorner(textOnly || keepPicture || Boolean(restored), setCornerRadiusRatio);
  /** Frame thickness in px on the 512 sticker; 0 = no frame. */
  const [borderKind, setBorderKind] = useState<BorderKind>(restoredStyle?.borderKind ?? 'smooth');
  const [borderGapPx, setBorderGapPx] = useState(restoredStyle?.borderGapPx ?? 0);
  const [borderWidthPx, setBorderWidthPx] = useState(restoredStyle?.borderWidthPx ?? 0);
  const [borderColor, setBorderColor] = useState(restoredStyle?.borderColor ?? '#FFFFFF');
  /** Last own format ("Eigenes"), kept while the editor is open. */
  const [customAspect, setCustomAspect] = useState(restored?.customAspect ?? DEFAULT_CUSTOM_ASPECT);
  /** Own colours (hex field or picker) in this session, newest first. */
  const [recentColors, setRecentColors] = useState<string[]>([]);

  const memeTexts = useMemeTexts(
    textOnly && !restored,
    restoredStyle
      ? withLegacyLines(restoredStyle.texts, restoredStyle.strokes, restoredStyle.crop, restored?.picture?.source ?? media, LINE_STYLE)
      : undefined
  );
  const art = useLookAndPaint(restored);

  const [trimStartMs, setTrimStartMs] = useState(restoredStyle?.trimStartMs ?? 0);
  const [trimEndMs, setTrimEndMs] = useState(() =>
    restoredStyle?.trimEndMs ?? (media.durationMs > 0 ? Math.min(media.durationMs, keepPicture ? 10000 : 6500) : 4000)
  );
  const [speedMultiplier, setSpeedMultiplier] = useState(restoredStyle?.speedMultiplier ?? 1);
  const [tempoPoints, setTempoPoints] = useState<CurvePoint[]>(restoredStyle?.tempoPoints ?? NO_POINTS);
  const [volumePoints, setVolumePoints] = useState(savedVolumePoints);
  /** When each moment of the clip plays in the sticker; the one calculation behind every length and the preview. */
  const timing = useMemo(() => timeMap(tempoPoints, speedMultiplier, trimStartMs, trimEndMs),
    [tempoPoints, speedMultiplier, trimStartMs, trimEndMs]);
  const [playback, setPlayback] = useState<Playback>(restoredStyle?.playback ?? 'loop');
  const [reverse, setReverse] = useState(restoredStyle?.reverse === true);
  const frameEdits = useFrameEdits(restoredStyle);
  const [stillFrameMs, setStillFrameMs] = useState<number | undefined>(restored?.stillFrameMs);
  /** Sub-tab of "Trimmen" and the handle being set frame by frame (long press). */
  const [trimFine, setTrimFine] = useState<FineHandle | null>(null);
  const [scrubMs, setScrubMs] = useState<number | null>(null);
  /** Playhead stopped by the user (pause or dragged); null while playing. */
  const [parkedMs, setParkedMs] = useState<number | null>(null);
  const [playheadMs, setPlayheadMs] = useState(0);
  const corner = useCornerFill({
    media: source, crop, angle: pic.orientation.angle ?? 0, saved: restored?.picture?.orientation.corners === 'fill' ? { ...restoredStyle?.cornerFill, mode: 'extend', corners: 15 } : restoredStyle?.cornerFill, cropTab: mode === 'crop' && !textOnly,
    atMs: parkedMs ?? playheadMs, rounding,
  });
  const { cornerFill, setCornerFill } = corner;
  const [timelineThumbs, setTimelineThumbs] = useState<string[]>([]);
  const frameCutout = useFrameCutoutPreview(source, art.frameCutout, trimStartMs, trimEndMs, mode === 'trim', art.frameCutoutOptions, crop);

  // Run Smart Auto-Crop once when media opens (detects TikTok sticker preview sheets!)
  useEffect(() => {
    if (textOnly || restored || keepPicture) return;
    let active = true;
    const request = ++cropRequest.current;
    WaStickerBridge.detectSmartCrop(media.uri, media.kind)
      .then((res) => {
        if (!active || cropRequest.current !== request) return;
        setCrop({ x: res.x, y: res.y, width: res.width, height: res.height });
        setGifAreas(areasOf(res));
        setCropNotice(res.removedBorderPx ?? null);
        setAutoDetectedTikTok(res.detectedTikTokSheet);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAutoCropDone(true);
      });
    return () => {
      active = false;
    };
  }, [media.uri, media.kind, media.width, media.height, textOnly, restored, keepPicture, setCrop]);

  useNoticeTimeout(cropNotice, () => setCropNotice(null), 'short');

  // Load filmstrip thumbnails for video/gif trimming
  useEffect(() => {
    if (!openedAnimated) return;
    let active = true;
    WaStickerBridge.getTimelineThumbnails(media.uri, media.kind, 8)
      .then((thumbs) => {
        if (active) setTimelineThumbs(thumbs);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [media.uri, media.kind, openedAnimated]);

  const borderStyle = borderStyleFor(borderWidthPx, borderColor);

  /** Picking a colour while the frame is off turns it on. */
  const selectBorderColor = (hex: string) => {
    setBorderColor(hex);
    if (borderWidthPx <= 0) setBorderWidthPx(BORDER_RULER.onDefault);
  };

  const selectAspect = (next: AspectLock) => {
    cropRequest.current += 1;
    if (next === 'free') setUnlockedCropMode('free');
    setAspectLock(next);
    setCrop((prev) => fitCropToAspectLock(prev, source.width, source.height, next));
  };

  const areaNow = unlockedCropMode === 'auto' && aspectLock === 'free' ? areaIndex(gifAreas, crop) : null;
  /** "Auto"; tapped again while it is on, the next area of the recording. */
  const runSmartAutoCrop = async () => {
    const request = ++cropRequest.current;
    setUnlockedCropMode('auto');
    setAspectLock('free');
    if (areaNow !== null) {
      setCrop(gifAreas[(areaNow + 1) % gifAreas.length]!);
      return;
    }
    const res = await WaStickerBridge.detectSmartCrop(source.uri, source.kind);
    if (cropRequest.current !== request) return;
    setCrop({ x: res.x, y: res.y, width: res.width, height: res.height });
    setGifAreas(areasOf(res));
    setCropNotice(res.removedBorderPx ?? null);
    setAutoDetectedTikTok(res.detectedTikTokSheet);
  };

  const subject = useSubjectCrop({
    source,
    crop,
    aspectLock,
    atMs: parkedMs ?? playheadMs,
    begin: () => ++cropRequest.current,
    isCurrent: (request) => cropRequest.current === request,
    apply: (next) => {
      setUnlockedCropMode('subject');
      setCrop(next);
    },
  });
  const lines = useLineLayers(memeTexts, crop, source, art.eraser);
  const cropHelp = useCropHelp(mode === 'crop');

  /** Switch to free aspect and apply a fixed crop preset. */
  const applyCropPreset = (preset: NormalizedCrop, selected: UnlockedCropMode = 'auto') => {
    cropRequest.current += 1;
    setUnlockedCropMode(selected);
    setAspectLock('free');
    setCrop(preset);
  };

  const photoCutout = useCutout({
    media: source, crop, onSubjectCrop: applyCropPreset, restored: restored?.cutout, open: mode === 'cutout' && autoCropDone,
  });

  /**
   * Turns or mirrors the photo. The copy is always made from the original; the
   * crop follows so it still covers the same part of the image. A cut-out is
   * made again on the new picture.
   */
  const reorient = (
    next: Orientation,
    mapCrop: (c: NormalizedCrop) => NormalizedCrop
  ) => {
    if (isAnimated) return;
    void pic.orient(next, (picture) => {
      if (next.turns !== pic.orientation.turns && next.flipH === pic.orientation.flipH) haptic('snap');
      photoCutout.reset();
      if ((next.angle ?? 0) !== 0 && next.angle !== pic.orientation.angle && cornerFill.mode !== 'off') {
        corner.changeCornerFill({ ...cornerFill, corners: 15 });
      }
      setCrop((prev) => {
        const mapped = mapCrop(prev);
        return aspectLock === 'free'
          ? mapped
          : fitCropToAspectLock(mapped, picture.width, picture.height, aspectLock);
      });
    });
  };

  const tilt = useTilt(pic.orientation, (next) =>
    reorient(next, (c) => c)
  );

  const horizon = useHorizon(source, pic.orientation, tilt);
  const turnLeft = () => {
    horizon.reset();
    reorient(turnCounterClockwise(pic.orientation), (c) => turnCropClockwise(turnCropClockwise(turnCropClockwise(c))));
  };
  const flip = () => {
    horizon.reset();
    reorient(flipVertical(pic.orientation), (c) => ({ ...c, y: 1 - c.y - c.height }));
  };

  /** "Als Standbild": continue with the frame at `atMs` as a photo, in "Zuschnitt". */
  const makeStill = (atMs: number) => {
    if (!isAnimated) return;
    void pic.makeStill(atMs, () => {
      setStillFrameMs(atMs);
      setParkedMs(null);
      setMode('crop');
    });
  };

  /** The video or GIF became a still: "Zurück zum Video" brings it back, in "Trimmen". */
  const canBackToVideo = openedAnimated && !isAnimated;
  const backToVideo = () => {
    if (!canBackToVideo) return;
    photoCutout.reset();
    pic.restoreOriginal();
    setMode('trim');
  };

  const myStyle = useMyStyle({
    current: () => ({
      aspectLock,
      cornerRadiusRatio,
      cornerRadii: rounding.individual,
      borderWidthPx,
      borderKind,
      borderGapPx,
      borderColor,
      textStyle: memeTexts.activeStyle,
      look: art.look,
    }),
    apply: (st) => {
      const p = st.parts;
      if (p.format && !textOnly) selectAspect(st.aspectLock);
      if (p.corner) rounding.restore(st.cornerRadiusRatio, st.cornerRadii);
      if (p.border) setBorderWidthPx(st.borderWidthPx);
      if (p.borderColor) setBorderColor(st.borderColor);
      if (p.borderKind) setBorderKind(st.borderKind ?? 'smooth');
      if (p.borderGap) setBorderGapPx(st.borderGapPx ?? 0);
      memeTexts.patchAllStyles((t) => styleTextPatch(t, st));
      if (p.look) art.setLook(st.look);
    },
  });

  const history = useEditHistory(
    {
      crop,
      aspectLock,
      unlockedCropMode,
      cornerRadiusRatio,
      cornerRadii: rounding.individual,
      cornerFill,
      borderWidthPx,
      borderKind,
      borderGapPx,
      borderColor,
      texts: memeTexts.texts,
      look: art.look,
      trimStartMs,
      trimEndMs,
      speedMultiplier,
      tempoPoints,
      volumePoints,
      playback,
      reverse,
      frameDrops: frameEdits.drops,
      frameFactors: frameEdits.factors,
      cutout: photoCutout.snapshot,
    },
    (v) => {
      setCrop(v.crop);
      setAspectLock(v.aspectLock);
      setUnlockedCropMode(v.unlockedCropMode);
      rounding.restore(v.cornerRadiusRatio, v.cornerRadii);
      setCornerFill(v.cornerFill);
      setBorderWidthPx(v.borderWidthPx);
      setBorderKind(v.borderKind);
      setBorderGapPx(v.borderGapPx);
      setBorderColor(v.borderColor);
      memeTexts.replaceAll(v.texts);
      art.setLook(v.look);
      setTrimStartMs(v.trimStartMs);
      setTrimEndMs(v.trimEndMs);
      setSpeedMultiplier(v.speedMultiplier);
      setTempoPoints(v.tempoPoints);
      setVolumePoints(v.volumePoints);
      setPlayback(v.playback);
      setReverse(v.reverse);
      frameEdits.replace({ drops: v.frameDrops, factors: v.frameFactors });
      photoCutout.restore(v.cutout);
    },
    autoCropDone
  );

  /** Quick taps and strokes in a row: each one is its own undo step. */
  const step = <A extends unknown[]>(change: (...args: A) => void) => (...args: A) => {
    history.checkpoint();
    change(...args);
  };
  const cutout = {
    ...photoCutout,
    addStroke: step(photoCutout.addStroke),
    tapAt: step(photoCutout.tapAt),
    toggleSubject: step(photoCutout.toggleSubject),
    startOver: step(photoCutout.startOver),
  };

  const rememberColor = (hex: string) =>
    setRecentColors((prev) =>
      [hex, ...prev.filter((c) => c !== hex)].slice(0, MAX_RECENT_COLORS)
    );

  /**
   * Render settings as sent to the native renderer. A cut-out has no frame: its
   * outline ("Freistellen → Kontur") travels as border width and colour.
   */
  const frameCut = isAnimated && art.frameCutout;
  const photoCut = cutout.active && !cutout.empty;
  const outline = photoCut
    ? { px: cutout.outlinePx, color: cutout.outlineColor }
    : frameCut
      ? { px: art.frameOutlinePx, color: art.frameOutlineColor }
      : null;
  const styleConfig: StickerStyleConfig = {
    crop,
    cornerRadiusRatio,
    cornerRadii: rounding.individual,
    cornerFill,
    borderKind,
    borderGapPx,
    borderStyle: outline ? borderStyleFor(outline.px, outline.color) : borderStyle,
    borderWidthPx: outline ? outline.px : borderWidthPx,
    borderColor: outline ? outline.color : borderColor,
    texts: memeTexts.texts,
    cutoutUri: photoCut ? cutout.activeUri : null,
    cutoutFrames: frameCut,
    frameCutoutOptions: art.frameCutoutOptions,
    subjectOutline: outline != null && outline.px > 0,
    cutoutBackground: frameCut
      ? art.frameBackground
      : photoCut && cutout.backdropInSticker && cutout.backdropTint && cutout.backdropOpacity > 0
        ? hexWithAlpha(cutout.backdropTint, cutout.backdropOpacity)
        : null,
    cutoutClip: frameCut || cutout.clipAtEdge,
    look: art.look,
    // Lines are layers in `texts` since #307.
    strokes: [],
    trimStartMs,
    trimEndMs,
    speedMultiplier,
    ...(tempoPoints.length > 0 ? { tempoPoints } : {}),
    playback,
    reverse,
    frameDrops: frameEdits.drops,
    frameFactors: frameEdits.factors,
  };

  const draft: EditorDraftSettings = {
    mode,
    stillFrameMs,
    picture: { base: pic.base, source, orientation: pic.orientation },
    aspectLock,
    unlockedCropMode,
    customAspect,
    style: { ...styleConfig, borderWidthPx, borderColor },
    frameCutout: art.frameCutout,
    frameBackground: art.frameBackground,
    frameOutlinePx: art.frameOutlinePx,
    frameOutlineColor: art.frameOutlineColor,
    cutout: cutout.draft,
  };

  return {
    draft,
    isAnimated,
    source,
    orientation: pic.orientation,
    orienting: pic.busy,
    turn: () => { horizon.reset(); reorient(turnClockwise(pic.orientation), turnCropClockwise); },
    mirror: () => { horizon.reset(); reorient(mirror(pic.orientation), mirrorCrop); },
    tilt,
    horizon,
    turnLeft,
    flip,
    makeStill,
    canBackToVideo,
    backToVideo,
    mode,
    setMode: (next: EditorMode) => {
      // A paused playhead and "Feinschnitt" only belong to "Trimmen"; other tools see the video play.
      if (next !== 'trim') { setParkedMs(null); setTrimFine(null); setScrubMs(null); }
      if (next !== 'crop') { corner.closeCornerFill(); horizon.reset(); }
      setMode(next);
    },
    cropTool,
    setCropTool: (tool: CropTool) => { if (tool !== 'turn') horizon.reset(); setCropTool(tool); },
    textColorOpen,
    setTextColorOpen,
    aspectLock,
    unlockedCropMode,
    selectAspect,
    crop,
    setCrop,
    autoDetectedTikTok,
    runSmartAutoCrop,
    gifAreas,
    /** The area the crop stands on, or null (none to choose, or moved by hand). */
    gifArea: areaNow,
    runSubjectCrop: subject.run,
    subjectLabel: subject.label,
    cropHelp,
    cropNotice,
    cropInset,
    autoCropDone,
    applyCropPreset,
    cornerRadiusRatio,
    cornerRadii: rounding.individual,
    rounding,
    setCornerRadiusRatio,
    ...corner,
    borderStyle,
    borderWidthPx,
    setBorderWidthPx,
    borderKind,
    setBorderKind,
    borderGapPx,
    setBorderGapPx,
    borderColor,
    selectBorderColor,
    customAspect,
    setCustomAspect,
    recentColors,
    rememberColor,
    memeTexts,
    lines,
    art,
    myStyle,
    history,
    trimStartMs,
    trimEndMs,
    setTrimRange: (s: number, e: number) => {
      setTrimStartMs(s);
      setTrimEndMs(e);
    },
    speedMultiplier,
    setSpeedMultiplier,
    tempoPoints,
    setTempoPoints,
    volumePoints,
    setVolumePoints,
    timing,
    playback,
    setPlayback,
    reverse,
    setReverse,
    frameEdits,
    stillFrameMs,
    trimFine,
    setTrimFine,
    scrubMs,
    setScrubMs,
    parkedMs,
    setParkedMs,
    playheadMs,
    setPlayheadMs,
    timelineThumbs,
    cutout,
    frameCutout: {
      ...frameCutout,
      toggle: (on: boolean) => {
        if (on) frameCutout.retry();
        art.setFrameCutout(on);
      },
    },
    styleConfig,
  };
}

export type EditorSettings = ReturnType<typeof useEditorSettings>;
