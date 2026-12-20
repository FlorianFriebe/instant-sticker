/**
 * Screen-reader summaries, appearance cycling and the adaptive settings overview layout.
 */
import { MAX_FONT_SCALE, Space } from '../../theme';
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

/** A row in the non-scrolling overview: an index into either the quick tiles or the category list. */
export type SettingsHomeUnit = { kind: 'quick' | 'category' | 'tip'; start: number; count: number; height: number };
export interface SettingsHomeLayout {
  quickColumns: number;
  categoryColumns: number;
  pages: SettingsHomeUnit[][];
}

/** Plan for the measured area below the header, never reducing font or touch-target sizes. */
export function settingsHomeLayout(width: number, height: number, fontScale: number): SettingsHomeLayout {
  const scale = Math.max(1, Math.min(MAX_FONT_SCALE, fontScale));
  const quickColumns = width >= 340 * scale ? 4 : width >= 146 ? 2 : 1;
  const categoryColumns = width >= 520 ? 2 : 1;
  const quickHeight = scale > 1.15 ? 80 : 72;
  const categoryHeight = width / categoryColumns < 220 ? 72 : scale > 1.15 ? 54 : 48;
  const gap = Space.sm;
  const pagerHeight = 48;
  const units: SettingsHomeUnit[] = [];
  for (let start = 0; start < 4; start += quickColumns) {
    units.push({ kind: 'quick', start, count: Math.min(quickColumns, 4 - start), height: quickHeight });
  }
  for (let start = 0; start < 6; start += categoryColumns) {
    units.push({ kind: 'category', start, count: Math.min(categoryColumns, 6 - start), height: categoryHeight });
  }
  units.push({ kind: 'tip', start: 6, count: 1, height: categoryHeight });
  const between = (previous: SettingsHomeUnit | undefined, next: SettingsHomeUnit) =>
    previous && (previous.kind !== 'category' || next.kind !== 'category') ? gap : 0;
  const requiredHeight = (rows: SettingsHomeUnit[]) =>
    rows.reduce((sum, unit, index) => sum + unit.height + between(rows[index - 1], unit), 0);
  const fill = (rows: SettingsHomeUnit[], budget: number) => {
    const extra = Math.max(0, budget - requiredHeight(rows)) / rows.length;
    return rows.map((unit) => ({ ...unit, height: unit.height + extra }));
  };
  if (requiredHeight(units) <= height) return { quickColumns, categoryColumns, pages: [fill(units, height)] };
  // Explicit page buttons keep every destination reachable in unusually short windows.
  const budget = Math.max(0, height - pagerHeight - gap);
  const pages: SettingsHomeUnit[][] = [];
  let current: SettingsHomeUnit[] = [];
  let used = 0;
  for (const unit of units) {
    if (current.length && used + between(current[current.length - 1], unit) + unit.height > budget) {
      pages.push(current);
      current = [];
      used = 0;
    }
    used += between(current[current.length - 1], unit) + unit.height;
    current.push(unit);
  }
  if (current.length) pages.push(current);
  return { quickColumns, categoryColumns, pages: pages.map((page) => fill(page, budget)) };
}
