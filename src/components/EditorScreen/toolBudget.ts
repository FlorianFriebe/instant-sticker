/**
 * Height budget of the editor tool tabs: which rows each tab stacks, so a test can check
 * that every tab fills the fixed `EditorLayout.toolsHeight` exactly on the `ToolGrid` (#272).
 */
import { Control, LayerLayout, StickerGridLayout, ToolGrid, TrimLayout, WideControl } from '../../theme';

/** One tab as it shows when opened: the heights of its rows from top to bottom. */
export interface ToolStack {
  rows: number[];
  gap: number;
}

/** Total height of a stack: all rows plus the gaps between them. */
export function stackHeight({ rows, gap }: ToolStack): number {
  if (rows.length === 0) return 0;
  return rows.reduce((sum, h) => sum + h, 0) + gap * (rows.length - 1);
}

const row = Control.height;

/** The full grid: head row, then `ToolGrid.rows` rows, all `Control.rowGap` apart. */
export const GRID_STACK: ToolStack = {
  rows: [ToolGrid.headHeight, ...Array.from({ length: ToolGrid.rows }, () => row)],
  gap: Control.rowGap,
};

const LOOK_FILTER_STACK: ToolStack = {
  rows: [ToolGrid.headHeight, ToolGrid.twoRows, row, row],
  gap: Control.rowGap,
};
const TURN_STACK: ToolStack = {
  rows: [ToolGrid.headHeight, row, ToolGrid.twoRows, row],
  gap: Control.rowGap,
};
const CUTOUT_BODY_STACK: ToolStack = {
  rows: [ToolGrid.headHeight, ToolGrid.bodyHeight],
  gap: Control.rowGap,
};
/** Evenly distributed tablet rows, with larger excess space kept between the controls. */
export function tabletRowHeight(bodyHeight: number, rows: number = ToolGrid.rows): number {
  const available = (bodyHeight - (rows - 1) * WideControl.rowGap) / rows;
  return Math.min(Control.tabletMaxRow, Math.max(WideControl.height, available));
}

/** #346: sound track + readout as one block, then Lautst. and the button row. */
const STILL_SOUND_STACK: ToolStack = {
  rows: [TrimLayout.timelineHeight, row, row],
  gap: Control.rowGap,
};

/** #418: the tab bar, both tracks with the length line, then two rows of four equal columns. */
const TIMELINE_STACK: ToolStack = {
  rows: [ToolGrid.headHeight, TrimLayout.tracksHeight, row, row],
  gap: Control.rowGap,
};

/** Height a stack takes in the panel: its rows plus the free space under the last row. */
export function panelHeight(stack: ToolStack): number {
  return stackHeight(stack) + ToolGrid.bottom;
}

/** "Text" tab: the layer strip, then the rows of Text, Stift and Sticker (closed colour fields). */
export const LAYER_STACKS: Record<'text' | 'pen' | 'sticker', ToolStack> = {
  // Strip, Schrift, Stil, Farbe, Effekt.
  text: { rows: [LayerLayout.stripHeight, row, row, row, row], gap: Control.rowGap },
  // Strip, Dicke, Farbe, Pinsel (S6, #278), Radierer.
  pen: { rows: [LayerLayout.stripHeight, row, row, row, row], gap: Control.rowGap },
  // Strip, then (gap Control.gap inside) three full emoji rows, the hairline and the bar.
  sticker: {
    rows: [LayerLayout.stripHeight + Control.rowGap - Control.gap, StickerGridLayout.rowHeight * 3, 1, row],
    gap: Control.gap,
  },
};

/** K1 (#279): Sticker while nothing is on the sticker: no strip, four emoji rows, hairline, bar. */
export const STICKER_EMPTY_STACK: ToolStack = {
  rows: [StickerGridLayout.rowHeight * 4, 1, row],
  gap: Control.gap,
};

/** Layer card (long press on a chip): room on top + header, two button rows, two rows of number fields. */
export const LAYER_CARD_STACK: ToolStack = {
  rows: [LayerLayout.cardTop + Control.chipHeight, row, row, row, row],
  gap: Control.rowGap,
};

/**
 * Every tool tab and sub-tab with the issue that puts it on the grid. `null` = already on the
 * grid: its stack must fill the panel exactly. A tab with an open issue may still end higher,
 * but never below the panel. When a tab issue is built, its entry gets `null` and a stack.
 */
export const GRID_TABS: { tab: string; stack: ToolStack | null; issue: number | null }[] = [
  { tab: 'Text', stack: LAYER_STACKS.text, issue: null },
  { tab: 'Stift', stack: LAYER_STACKS.pen, issue: null },
  { tab: 'Sticker', stack: LAYER_STACKS.sticker, issue: null },
  { tab: 'Zuschnitt → Zuschnitt', stack: GRID_STACK, issue: null },
  { tab: 'Zuschnitt → Ecken füllen', stack: GRID_STACK, issue: null },
  { tab: 'Zuschnitt → Drehen', stack: TURN_STACK, issue: null },
  { tab: 'Zuschnitt → Rundung', stack: GRID_STACK, issue: null },
  { tab: 'Zuschnitt → Kontur', stack: GRID_STACK, issue: null },
  { tab: 'Look → Filter', stack: LOOK_FILTER_STACK, issue: null },
  { tab: 'Look → Licht', stack: GRID_STACK, issue: null },
  { tab: 'Freistellen → Auswahl', stack: GRID_STACK, issue: null },
  { tab: 'Freistellen → Rand (ohne Motiv)', stack: CUTOUT_BODY_STACK, issue: null },
  { tab: 'Freistellen → Rand', stack: GRID_STACK, issue: null },
  { tab: 'Video-Freistellen → Auswahl', stack: GRID_STACK, issue: null },
  { tab: 'Video-Freistellen → Rand (ohne Motiv)', stack: CUTOUT_BODY_STACK, issue: null },
  { tab: 'Video-Freistellen → Rand', stack: CUTOUT_BODY_STACK, issue: null },
  { tab: 'Trimmen → Zeitleiste', stack: TIMELINE_STACK, issue: null },
  { tab: 'Trimmen → Ton', stack: GRID_STACK, issue: null },
  { tab: 'Ton (Standbild)', stack: STILL_SOUND_STACK, issue: null },
];
