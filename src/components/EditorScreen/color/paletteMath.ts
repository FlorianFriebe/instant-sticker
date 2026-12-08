/** The user's own colour squares: parsing the stored list and changing one square (no React). */
import { normalizeHex } from './colorMath';

/**
 * Squares as stored: the default colours with the user's replacements. A stored list
 * that is missing, broken or shorter keeps the defaults where it has nothing valid.
 */
export function parsePalette(raw: string | null, defaults: string[]): string[] {
  let stored: unknown = null;
  try {
    stored = raw ? JSON.parse(raw) : null;
  } catch {
    stored = null;
  }
  const list = Array.isArray(stored) ? stored : [];
  return defaults.map((d, i) => {
    const v: unknown = list[i];
    return (typeof v === 'string' && normalizeHex(v)) || d;
  });
}

/** The palette with square `index` set to `hex` (out of range or invalid: unchanged). */
export function withSlot(palette: string[], index: number, hex: string): string[] {
  const value = normalizeHex(hex);
  if (!value || index < 0 || index >= palette.length) return palette;
  return palette.map((c, i) => (i === index ? value : c));
}
