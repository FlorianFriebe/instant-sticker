/**
 * Screen-reader summaries, appearance cycling and the adaptive settings overview layout.
 */
import { COLOR_WAYS, MAX_FONT_SCALE, Space, type ColorWay } from '../../theme';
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

/** "Aussehen und Vibration" row: light or dark, the colour and the vibration switch. */
export function lookSummary(mode: AppearanceMode, way: ColorWay, haptics: boolean): string {
  const color = COLOR_WAYS.find((w) => w.id === way)?.name ?? '';
  return `${appearanceWord(mode)} · ${color} · Vibration ${haptics ? 'an' : 'aus'}`;
}

/** Named groups on the settings start page, preserving the 7 destinations in order. */
export type SettingsGroupId = 'create' | 'app';

export const SETTINGS_GROUPS: readonly { id: SettingsGroupId; start: number; count: number }[] = [
  { id: 'create', start: 0, count: 3 },
  { id: 'app', start: 3, count: 4 },
];

/** A row in the non-scrolling overview: either a quick-tile row or a row inside a settings group. */
export type SettingsHomeUnit =
  | { kind: 'quick'; start: number; count: number; height: number }
  | { kind: 'group'; group: SettingsGroupId; start: number; count: number; height: number };

export interface SettingsHomeLayout {
  quickColumns: number;
  categoryColumns: number;
  /** True when the viewport has room for group titles above each card. */
  showHeaders: boolean;
  /** Height reserved for each group title when `showHeaders` is true. */
  headerHeight: number;
  /** True when each destination row is tall enough to show its one-line subtitle. */
  showSubtitles: boolean;
  pages: SettingsHomeUnit[][];
}

/** Vertical space between two adjacent layout units on the same page. */
export function settingsHomeGap(
  previous: SettingsHomeUnit | undefined,
  next: SettingsHomeUnit,
  showHeaders: boolean,
  headerHeight: number,
): number {
  const header = next.kind === 'group' && showHeaders ? headerHeight : 0;
  if (!previous) return header;
  if (previous.kind === 'group' && next.kind === 'group' && previous.group === next.group) return 0;
  return Space.sm + header;
}

/** Plan for the measured area below the header, never reducing font or touch-target sizes. */
export function settingsHomeLayout(width: number, height: number, fontScale: number): SettingsHomeLayout {
  const scale = Math.max(1, Math.min(MAX_FONT_SCALE, fontScale));
  const quickColumns = width >= 340 * scale ? 4 : width >= 146 ? 2 : 1;
  const categoryColumns = width >= 520 ? 2 : 1;
  const quickHeight = scale > 1.15 ? 80 : 72;
  const maxQuickHeight = scale > 1.15 ? 92 : 84;
  const categoryHeight = width / categoryColumns < 220 ? 72 : scale > 1.15 ? 54 : 48;
  const maxCategoryHeight = Math.round(66 * scale);
  const headerHeight = scale > 1.15 ? 26 : 22;
  const pagerHeight = 48;

  const units: SettingsHomeUnit[] = [];
  for (let start = 0; start < 4; start += quickColumns) {
    units.push({ kind: 'quick', start, count: Math.min(quickColumns, 4 - start), height: quickHeight });
  }
  for (const group of SETTINGS_GROUPS) {
    for (let offset = 0; offset < group.count; offset += categoryColumns) {
      units.push({
        kind: 'group',
        group: group.id,
        start: group.start + offset,
        count: Math.min(categoryColumns, group.count - offset),
        height: categoryHeight,
      });
    }
  }

  const requiredHeight = (rows: SettingsHomeUnit[], headers: boolean) =>
    rows.reduce((sum, unit, index) => sum + unit.height + settingsHomeGap(rows[index - 1], unit, headers, headerHeight), 0);

  const fill = (rows: SettingsHomeUnit[], budget: number, headers: boolean) => {
    const extra = Math.max(0, budget - requiredHeight(rows, headers)) / rows.length;
    return rows.map((unit) => ({
      ...unit,
      height: Math.min(unit.kind === 'quick' ? maxQuickHeight : maxCategoryHeight, unit.height + extra),
    }));
  };

  const subtitleThreshold = Math.ceil(58 * scale);
  const canShowSubtitles = (rows: SettingsHomeUnit[]) => {
    const groupRows = rows.filter((u) => u.kind === 'group');
    return groupRows.length > 0 && groupRows.every((u) => u.height >= subtitleThreshold);
  };

  if (requiredHeight(units, true) <= height) {
    const filled = fill(units, height, true);
    return {
      quickColumns,
      categoryColumns,
      showHeaders: true,
      headerHeight,
      showSubtitles: canShowSubtitles(filled),
      pages: [filled],
    };
  }
  if (requiredHeight(units, false) <= height) {
    const filled = fill(units, height, false);
    return {
      quickColumns,
      categoryColumns,
      showHeaders: false,
      headerHeight: 0,
      showSubtitles: canShowSubtitles(filled),
      pages: [filled],
    };
  }

  // Explicit page buttons keep every destination reachable in unusually short windows.
  const budget = Math.max(0, height - pagerHeight - Space.sm);
  const pages: SettingsHomeUnit[][] = [];
  let current: SettingsHomeUnit[] = [];
  let used = 0;
  for (const unit of units) {
    const step = settingsHomeGap(current[current.length - 1], unit, false, 0) + unit.height;
    if (current.length && used + step > budget) {
      pages.push(current);
      current = [];
      used = 0;
    }
    used += settingsHomeGap(current[current.length - 1], unit, false, 0) + unit.height;
    current.push(unit);
  }
  if (current.length) pages.push(current);
  const filledPages = pages.map((page) => fill(page, budget, false));
  return {
    quickColumns,
    categoryColumns,
    showHeaders: false,
    headerHeight: 0,
    showSubtitles: false,
    pages: filledPages,
  };
}
