import { useEffect, useState } from 'react';
import { WaStickerBridge } from '../../native/waSticker';
import type {
  AspectLock,
  LoadedMedia,
  NormalizedCrop,
  Playback,
  StickerStyleConfig,
} from '../../types';
import { fitCropToAspectLock } from '../CropCanvas';
import { useCutout } from './useCutout';
import { BORDER_RULER, borderStyleFor, DEFAULT_CUSTOM_ASPECT, type EditorMode } from './editorOptions';
import { useMemeTexts } from './useMemeTexts';
import {
  isOriented,
  mirror,
  mirrorCrop,
  NO_ORIENTATION,
  turnClockwise,
  turnCropClockwise,
  type Orientation,
} from './orientMath';
import type { CropTool } from './CropTools';
import type { TextTab } from './TextTools';
import type { TrimTab } from './TrimTools';
import type { TrimEdge } from './TrimStrip';

const MAX_RECENT_COLORS = 3;

/**
 * Everything the user edits on a sticker (crop, style, text, trim, speed),
 * plus smart auto-crop and timeline thumbnails loaded when the media opens.
 */
export function useEditorSettings(media: LoadedMedia) {
  const isAnimated = media.kind === 'gif' || media.kind === 'video';

  const textOnly = media.textOnly === true;
  const [mode, setMode] = useState<EditorMode>(textOnly ? 'text' : 'crop');
  /** Open tool of "Zuschnitt" and sub-tab of "Text", kept when switching tabs. */
  const [cropTool, setCropTool] = useState<CropTool>('format');
  const [textTab, setTextTab] = useState<TextTab>('font');
  const [aspectLock, setAspectLock] = useState<AspectLock>(textOnly ? '1:1' : 'free');
  const [crop, setCrop] = useState<NormalizedCrop>(
    textOnly ? { x: 0, y: 0, width: 1, height: 1 } : { x: 0.03, y: 0.09, width: 0.94, height: 0.79 }
  );
  const [autoDetectedTikTok, setAutoDetectedTikTok] = useState(false);

  const [cornerRadiusRatio, setCornerRadiusRatio] = useState<number>(textOnly ? 0 : 0.105);
  /** Frame thickness in px on the 512 sticker; 0 = no frame. */
  const [borderWidthPx, setBorderWidthPx] = useState(0);
  const [borderColor, setBorderColor] = useState('#FFFFFF');
  /** Last own format ("Eigenes"), kept while the editor is open. */
  const [customAspect, setCustomAspect] = useState(DEFAULT_CUSTOM_ASPECT);
  /** Own colours (hex field or picker) in this session, newest first. */
  const [recentColors, setRecentColors] = useState<string[]>([]);

  /** "Drehen": the photo as edited (a turned/mirrored copy of `media`, or `media` itself). */
  const [source, setSource] = useState<LoadedMedia>(media);
  const [orientation, setOrientation] = useState<Orientation>(NO_ORIENTATION);
  const [orienting, setOrienting] = useState(false);

  const memeTexts = useMemeTexts(textOnly);

  const [trimStartMs, setTrimStartMs] = useState(0);
  const [trimEndMs, setTrimEndMs] = useState(() =>
    media.durationMs > 0 ? Math.min(media.durationMs, 6500) : 4000
  );
  const [speedMultiplier, setSpeedMultiplier] = useState(1.0);
  const [playback, setPlayback] = useState<Playback>('loop');
  /** Sub-tab of "Trimmen" and the handle being set frame by frame (long press). */
  const [trimTab, setTrimTab] = useState<TrimTab>('speed');
  const [trimFine, setTrimFine] = useState<TrimEdge | null>(null);
  const [scrubMs, setScrubMs] = useState<number | null>(null);
  /** Playhead stopped by the user (pause or dragged); null while playing. */
  const [parkedMs, setParkedMs] = useState<number | null>(null);
  const [playheadMs, setPlayheadMs] = useState(0);
  const [timelineThumbs, setTimelineThumbs] = useState<string[]>([]);

  // Run Smart Auto-Crop once when media opens (detects TikTok sticker preview sheets!)
  useEffect(() => {
    if (textOnly) return;
    let active = true;
    WaStickerBridge.detectSmartCrop(media.uri, media.kind)
      .then((res) => {
        if (!active) return;
        setCrop({
          x: res.x,
          y: res.y,
          width: res.width,
          height: res.height,
        });
        setAutoDetectedTikTok(res.detectedTikTokSheet);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [media.uri, media.kind, textOnly]);

  // Load filmstrip thumbnails for video/gif trimming
  useEffect(() => {
    if (!isAnimated) return;
    let active = true;
    WaStickerBridge.getTimelineThumbnails(media.uri, media.kind, 8)
      .then((thumbs) => {
        if (active) setTimelineThumbs(thumbs);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [media.uri, media.kind, isAnimated]);

  const borderStyle = borderStyleFor(borderWidthPx, borderColor);

  /** Picking a colour while the frame is off turns it on. */
  const selectBorderColor = (hex: string) => {
    setBorderColor(hex);
    if (borderWidthPx <= 0) setBorderWidthPx(BORDER_RULER.onDefault);
  };

  const selectAspect = (next: AspectLock) => {
    setAspectLock(next);
    if (next !== 'free') {
      setCrop((prev) =>
        fitCropToAspectLock(prev, source.width, source.height, next)
      );
    }
  };

  const runSmartAutoCrop = async () => {
    const res = await WaStickerBridge.detectSmartCrop(source.uri, source.kind);
    setAspectLock('free');
    setCrop({ x: res.x, y: res.y, width: res.width, height: res.height });
    setAutoDetectedTikTok(res.detectedTikTokSheet);
  };

  /** Switch to free aspect and apply a fixed crop preset. */
  const applyCropPreset = (preset: NormalizedCrop) => {
    setAspectLock('free');
    setCrop(preset);
  };

  const cutout = useCutout(source, applyCropPreset);

  /**
   * Turns or mirrors the photo. The copy is always made from the original; the
   * crop follows so it still covers the same part of the image. A cut-out is
   * made again on the new picture.
   */
  const reorient = async (next: Orientation, mapCrop: (c: NormalizedCrop) => NormalizedCrop) => {
    if (orienting || isAnimated) return;
    setOrienting(true);
    try {
      const nextSource = isOriented(next)
        ? await WaStickerBridge.orientImage(media.uri, next.turns, next.flipH)
        : media;
      cutout.reset();
      setOrientation(next);
      setSource({ ...nextSource, displayName: media.displayName, fromShareIntent: media.fromShareIntent });
      setCrop((prev) => {
        const mapped = mapCrop(prev);
        return aspectLock === 'free'
          ? mapped
          : fitCropToAspectLock(mapped, nextSource.width, nextSource.height, aspectLock);
      });
    } catch {
      // Outside Android or unreadable photo: keep the picture as it is.
    } finally {
      setOrienting(false);
    }
  };

  const rememberColor = (hex: string) =>
    setRecentColors((prev) =>
      [hex, ...prev.filter((c) => c !== hex)].slice(0, MAX_RECENT_COLORS)
    );

  /**
   * Render settings as sent to the native renderer. A cut-out has no frame: its
   * outline ("Freistellen → Kontur") travels as border width and colour.
   */
  const cut = cutout.active;
  const styleConfig: StickerStyleConfig = {
    crop,
    cornerRadiusRatio,
    borderStyle: cut ? borderStyleFor(cutout.outlinePx, cutout.outlineColor) : borderStyle,
    borderWidthPx: cut ? cutout.outlinePx : borderWidthPx,
    borderColor: cut ? cutout.outlineColor : borderColor,
    texts: memeTexts.texts,
    cutoutUri: cutout.activeUri,
    subjectOutline: cut && cutout.outlinePx > 0,
    trimStartMs,
    trimEndMs,
    speedMultiplier,
    playback,
  };

  return {
    isAnimated,
    source,
    orientation,
    orienting,
    turn: () => reorient(turnClockwise(orientation), turnCropClockwise),
    mirror: () => reorient(mirror(orientation), mirrorCrop),
    mode,
    setMode: (next: EditorMode) => {
      // A paused playhead only belongs to "Trimmen"; other tools see the video play.
      if (next !== 'trim') setParkedMs(null);
      setMode(next);
    },
    cropTool,
    setCropTool,
    textTab,
    setTextTab,
    aspectLock,
    selectAspect,
    crop,
    setCrop,
    autoDetectedTikTok,
    runSmartAutoCrop,
    applyCropPreset,
    cornerRadiusRatio,
    setCornerRadiusRatio,
    borderStyle,
    borderWidthPx,
    setBorderWidthPx,
    borderColor,
    selectBorderColor,
    customAspect,
    setCustomAspect,
    recentColors,
    rememberColor,
    memeTexts,
    trimStartMs,
    trimEndMs,
    setTrimRange: (s: number, e: number) => {
      setTrimStartMs(s);
      setTrimEndMs(e);
    },
    speedMultiplier,
    setSpeedMultiplier,
    playback,
    setPlayback,
    trimTab,
    setTrimTab,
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
    styleConfig,
  };
}

export type EditorSettings = ReturnType<typeof useEditorSettings>;
