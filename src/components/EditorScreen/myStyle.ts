import type { MemeTextStyle } from '../../types';
import { DEFAULT_TEXT_STYLE } from './editorOptions';

/** "Mein Stil": the look the user saved to reuse on the next stickers. */
export interface MyStyle {
  cornerRadiusRatio: number;
  borderWidthPx: number;
  borderColor: string;
  textStyle: MemeTextStyle;
}

export const MY_STYLE_KEY = 'myStyle';

const HEX = /^#[0-9A-Fa-f]{6}$/;
const num = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : null;

/** Reads a saved style; null when missing or broken. Unknown text fields fall back to the default. */
export function parseMyStyle(raw: string | null): MyStyle | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    const corner = num(o.cornerRadiusRatio, 0, 0.5);
    const border = num(o.borderWidthPx, 0, 24);
    const color = typeof o.borderColor === 'string' && HEX.test(o.borderColor) ? o.borderColor : null;
    if (corner === null || border === null || color === null) return null;
    const t = (o.textStyle ?? {}) as Partial<MemeTextStyle>;
    return {
      cornerRadiusRatio: corner,
      borderWidthPx: Math.round(border),
      borderColor: color,
      textStyle: { ...DEFAULT_TEXT_STYLE, ...t },
    };
  } catch {
    return null;
  }
}

export const serializeMyStyle = (s: MyStyle): string => JSON.stringify(s);
