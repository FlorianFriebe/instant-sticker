/**
 * Height budget of the editor tool tabs: which rows each tab stacks, so a test can check
 * that every tab fits into the fixed `EditorLayout.toolsHeight` (nothing is cut off at the bottom).
 */
import { Control, LayerLayout, StickerGridLayout } from '../../theme';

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

/** Layer card (long press on a chip): room on top + header, two button rows, two rows of number fields. */
export const LAYER_CARD_STACK: ToolStack = {
  rows: [LayerLayout.cardTop + Control.chipHeight, row, row, row, row],
  gap: Control.rowGap,
};
