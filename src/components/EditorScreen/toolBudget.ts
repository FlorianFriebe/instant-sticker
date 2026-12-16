/**
 * Height budget of the editor tool tabs: which rows each tab stacks, so a test can check
 * that every tab fills the fixed `EditorLayout.toolsHeight` exactly on the `ToolGrid` (#272).
 */
import { Control, LayerLayout, StickerGridLayout, ToolGrid } from '../../theme';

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

/** Height a stack takes in the panel: its rows plus the free space under the last row. */
export function panelHeight(stack: ToolStack): number {
  return stackHeight(stack) + ToolGrid.bottom;
}

/** "Text" tab: the layer strip, then the rows of Text, Stift and Sticker (closed colour fields). */
export const LAYER_STACKS: Record<'text' | 'pen' | 'sticker', ToolStack> = {
  // Strip, Schrift, Stil, Farbe, Effekt.
  text: { rows: [LayerLayout.stripHeight, row, row, row, row], gap: Control.rowGap },
  // Strip, Dicke, Farbe, Radierer.
  pen: { rows: [LayerLayout.stripHeight, row, row, row], gap: Control.rowGap },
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
  { tab: 'Stift', stack: LAYER_STACKS.pen, issue: 278 },
  { tab: 'Sticker', stack: LAYER_STACKS.sticker, issue: null },
  { tab: 'Zuschnitt (Format, Drehen, Rundung, Kontur)', stack: null, issue: 273 },
  { tab: 'Look (Filter, Licht)', stack: null, issue: 281 },
  { tab: 'Freistellen (Auswahl, Rand)', stack: null, issue: 282 },
  { tab: 'Video-Freistellen', stack: null, issue: 283 },
  { tab: 'Trimmen (Tempo, Frames, Abspielen)', stack: null, issue: 284 },
];
