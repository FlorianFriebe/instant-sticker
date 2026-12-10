/**
 * Order and names of Text / Stift / Sticker: tapping the open "Text" tab again moves on to the next one,
 * and the tab shows the current one's icon and word with three dots for the position.
 */
import type { LayerTab } from './LayerTools';

export const LAYER_TABS: readonly LayerTab[] = ['text', 'pen', 'sticker'];

const LABELS: Record<LayerTab, string> = { text: 'Text', pen: 'Stift', sticker: 'Sticker' };

/** The word the editor tab shows for this sub-tab. */
export function layerLabel(tab: LayerTab): string {
  return LABELS[tab];
}

/** Text → Stift → Sticker → Text. */
export function nextLayerTab(tab: LayerTab): LayerTab {
  const i = LAYER_TABS.indexOf(tab);
  return LAYER_TABS[(i + 1) % LAYER_TABS.length]!;
}

/** Position for the three dots (0, 1 or 2). */
export function layerIndex(tab: LayerTab): number {
  return LAYER_TABS.indexOf(tab);
}
