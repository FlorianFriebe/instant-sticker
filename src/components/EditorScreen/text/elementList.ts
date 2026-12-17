/**
 * The element strip above Text / Stift / Sticker: which texts, emoji stickers, pictures and
 * drawn lines are on the sticker, in their drawing order (left = back). No React, so it is testable.
 */
import type { MemeFont, MemeTextItem } from '../../../types';
import type { LayerTab } from './LayerTools';

export type CanvasElement =
  | { kind: 'text'; id: string; label: string; num: number; font?: MemeFont }
  | { kind: 'emoji'; id: string; label: string }
  | { kind: 'image'; id: string; uri: string }
  | { kind: 'line'; id: string; num: number; color: string; shape?: 'circle' | 'rect' };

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

/** Every layer in drawing order; texts and lines are numbered among themselves. */
export function buildElements(texts: MemeTextItem[]): CanvasElement[] {
  const out: CanvasElement[] = [];
  let num = 0;
  let lineNum = 0;
  for (const t of texts) {
    if (t.line) out.push({ kind: 'line', id: t.id, num: ++lineNum, color: t.line.color, ...(t.line.shape ? { shape: t.line.shape } : {}) });
    else if (t.image) out.push({ kind: 'image', id: t.id, uri: t.image });
    else if (isEmojiText(t.text)) out.push({ kind: 'emoji', id: t.id, label: t.text.trim() });
    else out.push({ kind: 'text', id: t.id, label: chipLabel(t), num: ++num, ...(t.style.font !== 'meme' ? { font: t.style.font } : {}) });
  }
  return out;
}

/** The sub-tab an element belongs to: tapping its chip switches there. */
export function tabOf(el: CanvasElement): LayerTab {
  return el.kind === 'text' ? 'text' : el.kind === 'line' ? 'pen' : 'sticker';
}
