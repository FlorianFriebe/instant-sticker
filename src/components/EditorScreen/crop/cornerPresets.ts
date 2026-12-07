/** "Rundung" quick buttons (Eckig, TikTok, Eigene) and which one a value belongs to. */
import { CORNER_RULER } from '../editorOptions';

/** Which quick button of "Rundung" a value belongs to; null when none matches. */
export type CornerChoice = 'square' | 'tiktok' | 'own';

/** "Eckig": no rounding. */
export const CORNER_SQUARE = 0;
/** "TikTok": the rounding of the TikTok preview window (%). */
export const CORNER_TIKTOK = 10.5;
/** "Eigene" before the user has set one (%). */
export const CORNER_OWN_DEFAULT = 18;
/** App value that keeps "Eigene" between editor sessions. */
export const CORNER_OWN_KEY = 'cornerOwn';

/** True for the two fixed buttons; a ruler value there is not saved as "Eigene". */
export const isFixedCorner = (percent: number): boolean =>
  percent === CORNER_SQUARE || percent === CORNER_TIKTOK;

/** The quick button that lights up for a rounding in percent. */
export function cornerChoice(percent: number, own: number): CornerChoice | null {
  if (percent === CORNER_SQUARE) return 'square';
  if (percent === CORNER_TIKTOK) return 'tiktok';
  if (percent === own) return 'own';
  return null;
}

/** Reads the stored "Eigene" value: clamped to the ruler, on its steps, default if missing. */
export function parseOwnCorner(raw: string | null): number {
  const n = raw == null ? NaN : Number(raw);
  if (!Number.isFinite(n)) return CORNER_OWN_DEFAULT;
  const clamped = Math.min(CORNER_RULER.max, Math.max(CORNER_RULER.min, n));
  const stepped = Math.round(clamped / CORNER_RULER.step) * CORNER_RULER.step;
  return isFixedCorner(stepped) ? CORNER_OWN_DEFAULT : stepped;
}
