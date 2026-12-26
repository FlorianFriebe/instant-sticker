/** "Mein Stil": which settings a saved style carries, and applying it to a new sticker. */
import { parseRadii, mixedRadii } from '../crop/cornerRoundingMath';
import type { CornerRadii, BorderKind, AspectLock, LookFilter, LookSettings, MemeTextStyle } from '../../../types';
import { lookOps, NEUTRAL_LOOK } from '../../../look/lookMath';
import { colorName, DEFAULT_TEXT_STYLE, FONT_OPTIONS, LOOK_FILTERS, TEXT_ANIMS } from '../editorOptions';

/** One setting "Mein Stil" can carry; the person switches each on or off. */
export type StylePart =
  | 'format'
  | 'corner'
  | 'border'
  | 'borderColor'
  | 'borderKind'
  | 'borderGap'
  | 'font'
  | 'textColor'
  | 'textOutline'
  | 'effect'
  | 'look';

export const STYLE_GROUPS: { title: string; parts: StylePart[] }[] = [
  { title: 'Zuschnitt', parts: ['format', 'corner', 'border', 'borderColor', 'borderKind', 'borderGap'] },
  { title: 'Text', parts: ['font', 'textColor', 'textOutline', 'effect'] },
  { title: 'Look', parts: ['look'] },
];

export const STYLE_PART_LABELS: Record<StylePart, string> = {
  format: 'Zuschnitt',
  corner: 'Rundung',
  border: 'Kontur',
  borderColor: 'Konturfarbe',
  borderKind: 'Konturart',
  borderGap: 'Konturabstand',
  font: 'Schrift',
  textColor: 'Textfarbe',
  textOutline: 'Textkontur',
  effect: 'Effekt',
  look: 'Filter und Licht',
};

/** "Mein Stil": the look the user saved to reuse on the next stickers. */
export interface MyStyle {
  aspectLock: AspectLock;
  cornerRadiusRatio: number;
  cornerRadii?: CornerRadii;
  borderWidthPx: number;
  borderColor: string;
  borderKind?: BorderKind;
  borderGapPx?: number;
  textStyle: MemeTextStyle;
  look: LookSettings;
  /** Which settings "Anwenden" puts on the sticker; the rest stays as it is. */
  parts: Record<StylePart, boolean>;
}

/** Parts that are on when nothing was chosen yet (and for styles saved before the overview). */
export const DEFAULT_STYLE_PARTS: Record<StylePart, boolean> = {
  format: false,
  corner: true,
  border: true,
  borderColor: true,
  borderKind: false,
  borderGap: false,
  font: true,
  textColor: true,
  textOutline: true,
  effect: false,
  look: false,
};

export const MY_STYLE_KEY = 'myStyle';

/** Formats "Mein Stil" offers (fixed ratios the crop tool also knows). */
export const STYLE_FORMATS: { label: string; value: AspectLock }[] = [
  { label: 'Frei', value: 'free' },
  { label: '1:1', value: '1:1' },
  { label: '4:5', value: '4:5' },
  { label: '3:4', value: '3:4' },
  { label: '4:3', value: '4:3' },
  { label: '9:16', value: '9:16' },
  { label: '16:9', value: '16:9' },
];

/** A new sticker's own values (see useEditorSettings): the start for "Mein Stil" from the settings. */
export const DEFAULT_MY_STYLE: MyStyle = {
  aspectLock: 'free',
  cornerRadiusRatio: 0.105,
  borderWidthPx: 0,
  borderColor: '#FFFFFF',
  textStyle: DEFAULT_TEXT_STYLE,
  look: NEUTRAL_LOOK,
  parts: DEFAULT_STYLE_PARTS,
};

const HEX = /^#[0-9A-Fa-f]{6}$/;
const ASPECT = /^\d{1,2}:\d{1,2}$/;
const FILTERS = new Set<LookFilter>(LOOK_FILTERS.map((f) => f.value));
const num = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : null;

function parseLook(v: unknown): LookSettings {
  const o = (v ?? {}) as Partial<LookSettings>;
  return {
    filter: o.filter && FILTERS.has(o.filter) ? o.filter : NEUTRAL_LOOK.filter,
    brightness: num(o.brightness, -50, 50) ?? NEUTRAL_LOOK.brightness,
    contrast: num(o.contrast, -50, 50) ?? NEUTRAL_LOOK.contrast,
    saturation: num(o.saturation, -50, 50) ?? NEUTRAL_LOOK.saturation,
    ...(typeof o.strength === 'number' && { strength: num(o.strength, 0, 100) ?? 100 }),
    ...(typeof o.warmth === 'number' && { warmth: num(o.warmth, -50, 50) ?? 0 }),
    ...(typeof o.vignette === 'number' && { vignette: num(o.vignette, 0, 100) ?? 0 }),
  };
}

function parseParts(v: unknown): Record<StylePart, boolean> {
  const o = (v ?? {}) as Partial<Record<StylePart, unknown>>;
  const out = { ...DEFAULT_STYLE_PARTS };
  for (const key of Object.keys(out) as StylePart[]) {
    if (typeof o[key] === 'boolean') out[key] = o[key];
  }
  return out;
}

/** Reads a saved style; null when missing or broken. Unknown fields fall back to their defaults. */
export function parseMyStyle(raw: string | null): MyStyle | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    const corner = num(o.cornerRadiusRatio, 0, 0.5);
    const cornerRadii = parseRadii(o.cornerRadii);
    const border = num(o.borderWidthPx, 0, 24);
    const color = typeof o.borderColor === 'string' && HEX.test(o.borderColor) ? o.borderColor : null;
    if (corner === null || border === null || color === null) return null;
    const t = (o.textStyle ?? {}) as Partial<MemeTextStyle>;
    const aspect = typeof o.aspectLock === 'string' && ASPECT.test(o.aspectLock) ? (o.aspectLock as AspectLock) : 'free';
    return {
      aspectLock: aspect,
      cornerRadiusRatio: corner,
      ...(cornerRadii && { cornerRadii }),
      borderWidthPx: Math.round(border),
      borderColor: color,
      ...(o.borderKind !== undefined && { borderKind: o.borderKind === 'dash' || o.borderKind === 'dot' || o.borderKind === 'scribble' ? o.borderKind : 'smooth' }),
      ...(o.borderGapPx !== undefined && { borderGapPx: num(o.borderGapPx, 0, 16) ?? 0 }),
      textStyle: { ...DEFAULT_TEXT_STYLE, ...t },
      look: parseLook(o.look),
      parts: parseParts(o.parts),
    };
  } catch {
    return null;
  }
}

/**
 * Saved form of "Mein Stil". `lookOps` carries the look as native colour steps, so Express-Magnet
 * (ExpressStyle.kt) can use it without the app open.
 */
export const serializeMyStyle = (s: MyStyle): string => JSON.stringify({ ...s, lookOps: lookOps(s.look) });

/** A text's style with the switched-on text parts of `style` put on top. */
export function styleTextPatch(base: MemeTextStyle, style: MyStyle): MemeTextStyle {
  const { parts: p, textStyle: t } = style;
  return {
    ...base,
    ...(p.font ? { font: t.font, bold: t.bold, italic: t.italic, underline: t.underline, strike: t.strike, caps: t.caps } : {}),
    ...(p.textColor ? { color: t.color } : {}),
    ...(p.textOutline ? { outlineColor: t.outlineColor, outlinePx: t.outlinePx } : {}),
    ...(p.effect ? { anim: t.anim ?? 'none' } : {}),
  };
}

const formatPct = (ratio: number) => `${Math.round(ratio * 1000) / 10} %`.replace('.', ',');

/** Value shown next to a part in the overview, e.g. "12 %" or "4 px · Schwarz". */
export function describePart(part: StylePart, s: MyStyle): string {
  const t = s.textStyle;
  switch (part) {
    case 'format':
      return s.aspectLock === 'free' ? 'Frei' : `${s.aspectLock} fest`;
    case 'corner':
      return s.cornerRadii && mixedRadii(s.cornerRadii) ? 'Individuell' : formatPct(s.cornerRadiusRatio);
    case 'border':
      return s.borderWidthPx === 0 ? 'Aus' : `${s.borderWidthPx} px`;
    case 'borderKind':
      return { smooth: 'Glatt', dash: 'Strich', dot: 'Punkte', scribble: 'Kritzel' }[s.borderKind ?? 'smooth'];
    case 'borderGap':
      return `${s.borderGapPx ?? 0} px`;
    case 'borderColor':
      return colorName(s.borderColor);
    case 'font': {
      const name = FONT_OPTIONS.find((f) => f.value === t.font)?.label ?? t.font;
      const extras = [t.bold && 'fett', t.italic && 'kursiv', t.caps && 'GROSS'].filter(Boolean);
      return [name, ...extras].join(' · ');
    }
    case 'textColor':
      return colorName(t.color);
    case 'textOutline':
      return t.outlinePx === 0 ? 'Aus' : `${t.outlinePx} px · ${colorName(t.outlineColor)}`;
    case 'effect':
      return TEXT_ANIMS.find((a) => a.value === (t.anim ?? 'none'))?.label ?? 'Aus';
    case 'look': {
      const filter = LOOK_FILTERS.find((f) => f.value === s.look.filter)?.label ?? 'Original';
      const light = s.look.brightness !== 0 || s.look.contrast !== 0 || s.look.saturation !== 0;
      return light ? `${filter} · Licht angepasst` : filter;
    }
  }
}
