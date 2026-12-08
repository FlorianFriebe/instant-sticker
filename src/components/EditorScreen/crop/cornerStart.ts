/**
 * "Neue Sticker starten mit": the rounding every new sticker opens with (Eckig, TikTok or the
 * user's own), chosen in the settings and kept as an app value.
 */
import { createAppChoice } from '../../../app/appChoice';
import { CORNER_SQUARE, CORNER_TIKTOK, type CornerChoice } from './cornerPresets';

export const CORNER_START_CHOICES: readonly CornerChoice[] = ['square', 'tiktok', 'own'];

export const useCornerStart = createAppChoice<CornerChoice>('cornerStart', CORNER_START_CHOICES, 'tiktok');

/** Rounding (share of the shorter side) a new sticker starts with; [ownPercent] is "Eigene". */
export function startCornerRatio(choice: CornerChoice, ownPercent: number): number {
  const percent = choice === 'square' ? CORNER_SQUARE : choice === 'tiktok' ? CORNER_TIKTOK : ownPercent;
  return percent / 100;
}
