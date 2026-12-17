/** Converts editor settings into the flat keys WaStickerModule.kt reads. */
import { lookOps, type LookOp } from '../../look/lookMath';
import type {
  CornerFill,
  CornerRadii,
  BorderKind,
  MemeTextItem,
  FrameCutoutOptions,
  PaintStroke,
  MemeTextStyle,
  StickerStyleConfig,
} from '../../types';

/** Text look as the flat keys read by `memeTextStyle` in WaStickerModule.kt. */
export interface NativeTextStyleKeys {
  textFont: string;
  textColor: string;
  outlineColor: string;
  outlinePx: number;
  textBold: boolean;
  textItalic: boolean;
  textUnderline: boolean;
  textStrike: boolean;
  textCaps: boolean;
  textAnim: string;
  textShape: string;
  textShapeColor: string;
}

/** One entry of `memeTexts`, read by `memeTextItem` in WaStickerModule.kt. */
export interface NativeMemeText extends NativeTextStyleKeys {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  stretchW?: number;
  stretchH?: number;
  /** Picture layer: uri drawn in the box instead of `text` (`ImageLayers` in Kotlin). */
  image?: string;
  /** Cut off at the picture's edge (`MemeTextItem.clip` in Kotlin). */
  clip?: boolean;
  /** Below 1: the whole layer is see-through (`MemeTextItem.opacity` in Kotlin). */
  opacity?: number;
  flipX?: boolean;
  flipY?: boolean;
  /** Drawn line layer (#307): `LineShape` in Kotlin, points relative to the box. */
  line?: { color: string; width: number; points: number[]; opacity?: number };
}

/** Style keys read by `withStyleOptions` in WaStickerModule.kt. */
export interface NativeStyleOptions {
  cornerFill?: CornerFill;
  cornerRadii?: CornerRadii;
  borderKind?: BorderKind;
  borderGapPx?: number;
  borderColor: string;
  memeTexts: NativeMemeText[];
  cutout: boolean;
  cutoutAccuracy?: FrameCutoutOptions['accuracy'];
  cutoutArea?: FrameCutoutOptions['area'];
  subjectOutline: boolean;
  /** "#AARRGGBB" behind a cut-out subject, read by `withStyleOptions` in BridgeArgs.kt. */
  cutoutBackground: string | null;
  /** Outline stops at the picture's edge, read by `withStyleOptions` in BridgeArgs.kt. */
  cutoutClip: boolean;
  /** "Look": colour steps, read by `lookOps` in BridgeArgs.kt. */
  look: LookOp[];
  /** "Text → Stift": lines over the image, read by `paintStrokes` in BridgeArgs.kt. */
  strokes: PaintStroke[];
}

function textStyleKeys(t: MemeTextStyle): NativeTextStyleKeys {
  return {
    textFont: t.font,
    textColor: t.color,
    outlineColor: t.outlineColor,
    outlinePx: t.outlinePx,
    textBold: t.bold,
    textItalic: t.italic,
    textUnderline: t.underline,
    textStrike: t.strike,
    textCaps: t.caps,
    textAnim: t.anim ?? 'none',
    textShape: t.shape ?? 'none',
    textShapeColor: t.shapeColor ?? '#FFFFFF',
  };
}

export function nativeMemeText(item: MemeTextItem): NativeMemeText {
  const stretch = item.stretch ? { stretchW: item.stretch.w, stretchH: item.stretch.h } : {};
  const image = item.image ? { image: item.image } : {};
  const clip = item.clip ? { clip: true } : {};
  const opacity = item.opacity !== undefined && item.opacity < 1 ? { opacity: item.opacity } : {};
  const reflection = { ...(item.flipX ? { flipX: true } : {}), ...(item.flipY ? { flipY: true } : {}) };
  const line = item.line ? { line: item.line } : {};
  return {
    text: item.text, ...item.box, ...stretch, ...image, ...clip, ...opacity, ...reflection, ...line, ...textStyleKeys(item.style),
  };
}

export function styleOptions(cfg: StickerStyleConfig): NativeStyleOptions {
  return {
    borderColor: cfg.borderColor,
    borderKind: cfg.borderKind,
    borderGapPx: cfg.borderGapPx,
    ...(cfg.cornerRadii && { cornerRadii: cfg.cornerRadii }),
    ...(cfg.cornerFill && { cornerFill: cfg.cornerFill }),
    memeTexts: cfg.texts
      .filter((t) => !t.hidden && (t.image !== undefined || t.line !== undefined || t.text.trim().length > 0))
      .map(nativeMemeText),
    cutout: cfg.cutoutUri !== null || cfg.cutoutFrames,
    ...(cfg.cutoutFrames && cfg.frameCutoutOptions && {
      cutoutAccuracy: cfg.frameCutoutOptions.accuracy,
      cutoutArea: cfg.frameCutoutOptions.area,
    }),
    subjectOutline: cfg.subjectOutline,
    cutoutBackground: cfg.cutoutBackground,
    cutoutClip: cfg.cutoutClip,
    look: lookOps(cfg.look),
    strokes: cfg.strokes,
  };
}
