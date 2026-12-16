/**
 * The element strip above Text / Stift / Sticker: which texts, emoji stickers, pictures and
 * pen lines are on the sticker, in the order they were added. No React, so it is testable.
 */
import type { MemeFont, MemeTextItem, PaintStroke } from '../../../types';
import type { LayerTab } from './LayerTools';

export type CanvasElement =
  | { kind: 'text'; id: string; label: string; num: number; font?: MemeFont }
  | { kind: 'emoji'; id: string; label: string }
  | { kind: 'image'; id: string; uri: string }
  | { kind: 'line'; index: number; color: string };

const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}|\p{Emoji_Component}|\p{Emoji_Modifier}|‍|️|⃣|\s)+$/u;
const HAS_PICTOGRAPH = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;

/** True for a layer that holds only emojis ("Text → Sticker"), not words. */
export function isEmojiText(text: string): boolean {
  const t = text.trim();
  return t.length > 0 && HAS_PICTOGRAPH.test(t) && (EMOJI_ONLY.test(t) || /^\p{Regional_Indicator}+$/u.test(t));
}

/** Words of a text as one short line for its chip ("…" when still empty). */
export function chipLabel(item: Pick<MemeTextItem, 'text' | 'style'>): string {
  const flat = (item.style.caps ? item.text.toUpperCase() : item.text).replace(/\s+/g, ' ').trim();
  return flat || '…';
}

/** Texts (numbered among themselves), emoji stickers and pictures in order, then every pen line on its own. */
export function buildElements(texts: MemeTextItem[], strokes: PaintStroke[]): CanvasElement[] {
  const out: CanvasElement[] = [];
  let num = 0;
  for (const t of texts) {
    if (t.image) out.push({ kind: 'image', id: t.id, uri: t.image });
    else if (isEmojiText(t.text)) out.push({ kind: 'emoji', id: t.id, label: t.text.trim() });
    else out.push({ kind: 'text', id: t.id, label: chipLabel(t), num: ++num, ...(t.style.font !== 'meme' ? { font: t.style.font } : {}) });
  }
  strokes.forEach((s, index) => out.push({ kind: 'line', index, color: s.color }));
  return out;
}

/** The sub-tab an element belongs to: tapping its chip switches there. */
export function tabOf(el: CanvasElement): LayerTab {
  return el.kind === 'text' ? 'text' : el.kind === 'line' ? 'pen' : 'sticker';
}

/** Selection after deleting line `removed`: later lines move up by one. */
export function strokeSelectionAfterRemove(selected: number | null, removed: number): number | null {
  if (selected === null || selected === removed) return null;
  return selected > removed ? selected - 1 : selected;
}
