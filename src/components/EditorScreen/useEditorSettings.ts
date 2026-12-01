import { useEffect, useState } from 'react';
import { WaStickerBridge } from '../../native/waSticker';
import type {
  AspectLock,
  BorderStyle,
  LoadedMedia,
  MemeTextStyle,
  NormalizedCrop,
  StickerStyleConfig,
  MemeTextBox,
} from '../../types';
import { fitCropToAspectLock } from '../CropCanvas';
import { useCutout } from './useCutout';
import {
  DEFAULT_BOTTOM_BOX,
  DEFAULT_TEXT_STYLE,
  DEFAULT_TOP_BOX,
  type EditorMode,
} from './editorOptions';

export type TextField = 'top' | 'bottom';

const MAX_RECENT_COLORS = 4;

/**
 * Everything the user edits on a sticker (crop, style, text, trim, speed),
 * plus smart auto-crop and timeline thumbnails loaded when the media opens.
 */
export function useEditorSettings(media: LoadedMedia) {
  const isAnimated = media.kind === 'gif' || media.kind === 'video';

  const [mode, setMode] = useState<EditorMode>('crop');
  const [aspectLock, setAspectLock] = useState<AspectLock>('free');
  const [crop, setCrop] = useState<NormalizedCrop>({
    x: 0.03,
    y: 0.09,
    width: 0.94,
    height: 0.79,
  });
  const [autoDetectedTikTok, setAutoDetectedTikTok] = useState(false);

  const [cornerRadiusRatio, setCornerRadiusRatio] = useState<number>(0.105);
  const [borderStyle, setBorderStyle] = useState<BorderStyle>('none');
  const [thickBorder, setThickBorder] = useState(false);
  const [borderColor, setBorderColor] = useState('#FF6117');
  const [textStyle, setTextStyle] = useState<MemeTextStyle>(DEFAULT_TEXT_STYLE);
  /** Colours picked with "Eigene" in this session, newest first. */
  const [recentColors, setRecentColors] = useState<string[]>([]);

  const [topText, setTopText] = useState('');
  const [bottomText, setBottomText] = useState('');
  const [topBox, setTopBox] = useState<MemeTextBox>(DEFAULT_TOP_BOX);
  const [bottomBox, setBottomBox] = useState<MemeTextBox>(DEFAULT_BOTTOM_BOX);

  const [trimStartMs, setTrimStartMs] = useState(0);
  const [trimEndMs, setTrimEndMs] = useState(() =>
    media.durationMs > 0 ? Math.min(media.durationMs, 6500) : 4000
  );
  const [speedMultiplier, setSpeedMultiplier] = useState(1.0);
  const [scrubMs, setScrubMs] = useState<number | null>(null);
  const [playheadMs, setPlayheadMs] = useState(0);
  const [timelineThumbs, setTimelineThumbs] = useState<string[]>([]);

  // Run Smart Auto-Crop once when media opens (detects TikTok sticker preview sheets!)
  useEffect(() => {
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
  }, [media.uri, media.kind]);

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

  const borderWidthPx = borderStyle === 'none' ? 0 : thickBorder ? 16 : 9;

  const selectAspect = (next: AspectLock) => {
    setAspectLock(next);
    if (next !== 'free') {
      setCrop((prev) =>
        fitCropToAspectLock(prev, media.width, media.height, next)
      );
    }
  };

  const runSmartAutoCrop = async () => {
    const res = await WaStickerBridge.detectSmartCrop(media.uri, media.kind);
    setAspectLock('free');
    setCrop({ x: res.x, y: res.y, width: res.width, height: res.height });
    setAutoDetectedTikTok(res.detectedTikTokSheet);
  };

  /** Switch to free aspect and apply a fixed crop preset. */
  const applyCropPreset = (preset: NormalizedCrop) => {
    setAspectLock('free');
    setCrop(preset);
  };

  const cutout = useCutout(media, applyCropPreset);

  const updateTextStyle = (patch: Partial<MemeTextStyle>) =>
    setTextStyle((prev) => ({ ...prev, ...patch }));

  const setTextBox = (field: TextField, box: MemeTextBox) =>
    (field === 'top' ? setTopBox : setBottomBox)(box);

  const resetTextBoxes = () => {
    setTopBox(DEFAULT_TOP_BOX);
    setBottomBox(DEFAULT_BOTTOM_BOX);
  };

  const rememberColor = (hex: string) =>
    setRecentColors((prev) =>
      [hex, ...prev.filter((c) => c !== hex)].slice(0, MAX_RECENT_COLORS)
    );

  /** Render settings as sent to the native renderer. */
  const styleConfig: StickerStyleConfig = {
    crop,
    cornerRadiusRatio,
    borderStyle,
    borderWidthPx,
    borderColor,
    topText,
    bottomText,
    topBox,
    bottomBox,
    textStyle,
    cutoutUri: cutout.activeUri,
    subjectOutline: cutout.outline,
    trimStartMs,
    trimEndMs,
    speedMultiplier,
  };

  return {
    isAnimated,
    mode,
    setMode,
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
    setBorderStyle,
    thickBorder,
    toggleThickBorder: () => setThickBorder((v) => !v),
    borderWidthPx,
    borderColor,
    setBorderColor,
    textStyle,
    updateTextStyle,
    recentColors,
    rememberColor,
    topText,
    setTopText,
    bottomText,
    setBottomText,
    topBox,
    bottomBox,
    setTextBox,
    resetTextBoxes,
    trimStartMs,
    trimEndMs,
    setTrimRange: (s: number, e: number) => {
      setTrimStartMs(s);
      setTrimEndMs(e);
    },
    speedMultiplier,
    setSpeedMultiplier,
    scrubMs,
    setScrubMs,
    playheadMs,
    setPlayheadMs,
    timelineThumbs,
    cutout,
    styleConfig,
  };
}

export type EditorSettings = ReturnType<typeof useEditorSettings>;
