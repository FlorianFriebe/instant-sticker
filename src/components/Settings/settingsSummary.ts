/**
 * Grey summaries on the settings start page ("An · Express aus · 3 Apps") and the order the
 * "Aussehen" quick tile steps through.
 */
import type { AppearanceMode } from '../../types';
import type { CornerChoice } from '../EditorScreen/crop/cornerPresets';
import type { FangRules } from '../FangRules/fangRules';

/** "Sticker-Magnet" row: running, Express and the chosen apps. */
export function magnetSummary(running: boolean, rules: FangRules): string {
  const parts = [running ? 'An' : 'Aus', rules.express ? 'Express an' : 'Express aus'];
  if (rules.onlyApps) parts.push(rules.apps.length === 1 ? '1 App' : `${rules.apps.length} Apps`);
  return parts.join(' · ');
}

const CORNER_WORD: Record<CornerChoice, string> = { square: 'eckig', tiktok: 'TikTok-Rundung', own: 'eigene Rundung' };

/** "Editor" row: the rounding new stickers start with and start/end detection. */
export function editorSummary(corner: CornerChoice, autoLoop: boolean): string {
  return `Start ${CORNER_WORD[corner]} · Start/Ende ${autoLoop ? 'an' : 'aus'}`;
}

const APPEARANCE_ORDER: AppearanceMode[] = ['system', 'light', 'dark'];
const APPEARANCE_WORD: Record<AppearanceMode, string> = { system: 'System', light: 'Hell', dark: 'Dunkel' };

/** Tap on the quick tile: System → Hell → Dunkel → System. */
export function nextAppearance(mode: AppearanceMode): AppearanceMode {
  return APPEARANCE_ORDER[(APPEARANCE_ORDER.indexOf(mode) + 1) % APPEARANCE_ORDER.length]!;
}

export function appearanceWord(mode: AppearanceMode): string {
  return APPEARANCE_WORD[mode];
}
