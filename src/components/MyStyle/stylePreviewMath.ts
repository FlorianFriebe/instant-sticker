/** Sample sticker on the "Mein Stil" page: its size per format and which values it shows. */
import { resolveRadii, scaleRadii } from '../EditorScreen/crop/cornerRoundingMath';
import type { AspectLock } from '../../types';
import { DEFAULT_TEXT_STYLE } from '../EditorScreen/editorOptions';
import type { MyStyle } from '../EditorScreen/myStyle/myStyle';
import { NEUTRAL_LOOK } from '../../look/lookMath';

/** Sticker side in px that border and outline values refer to. */
const STICKER_PX = 512;

/** Width and height of the sample sticker for a format inside a `box`×`box` area. "Frei" shows a square. */
export function previewSize(lock: AspectLock, box: number): { width: number; height: number } {
  const [w, h] = lock === 'free' ? [1, 1] : lock.split(':').map(Number);
  if (!w || !h || w <= 0 || h <= 0) return { width: box, height: box };
  return w >= h ? { width: box, height: Math.round((box * h) / w) } : { width: Math.round((box * w) / h), height: box };
}

/**
 * What the sample sticker shows: switched-off parts stay neutral, as "Anwenden" leaves them alone.
 * With every text part off the sample has no text at all, so switching text off is visible.
 */
export function previewValues(style: MyStyle, box: number) {
  const { parts } = style;
  const size = previewSize(parts.format ? style.aspectLock : '1:1', box);
  const scale = Math.max(size.width, size.height) / STICKER_PX;
  const shorter = Math.min(size.width, size.height);
  const text = style.textStyle;
  return {
    ...size,
    radius: parts.corner ? shorter * Math.min(0.5, Math.max(0, style.cornerRadiusRatio)) : 0,
    cornerRadii: parts.corner && style.cornerRadii ? scaleRadii(resolveRadii(style.cornerRadiusRatio, style.cornerRadii), shorter) : undefined,
    borderWidth: parts.border ? style.borderWidthPx * scale : 0,
    borderColor: style.borderColor,
    borderKind: parts.borderKind ? style.borderKind ?? 'smooth' : 'smooth' as const,
    borderGap: parts.borderGap ? (style.borderGapPx ?? 0) * scale : 0,
    font: parts.font ? text.font : DEFAULT_TEXT_STYLE.font,
    textColor: parts.textColor ? text.color : DEFAULT_TEXT_STYLE.color,
    outlineColor: parts.textOutline ? text.outlineColor : DEFAULT_TEXT_STYLE.outlineColor,
    outlineWidth: parts.textOutline ? text.outlinePx * scale : 0,
    caps: parts.font ? text.caps : DEFAULT_TEXT_STYLE.caps,
    showText: parts.font || parts.textColor || parts.textOutline || parts.effect,
    look: parts.look ? style.look : NEUTRAL_LOOK,
  };
}
