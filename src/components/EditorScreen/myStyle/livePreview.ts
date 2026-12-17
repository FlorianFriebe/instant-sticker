/**
 * "Mein Stil" in the tablet's settings card shows the draft live on the sticker. Only parts that
 * can be undone exactly are shown that way (rounding, border, its colour, filter and light);
 * format would move the crop and text styles would flatten texts that differ.
 */
import type { StyleValues } from './useMyStyle';
import { DEFAULT_STYLE_PARTS, type MyStyle, type StylePart } from './myStyle';

const LIVE_PARTS: StylePart[] = ['corner', 'border', 'borderColor', 'borderKind', 'borderGap', 'look'];
const ALL_PARTS = Object.keys(DEFAULT_STYLE_PARTS) as StylePart[];

function onlyLive(parts: MyStyle['parts']): MyStyle['parts'] {
  const next = { ...parts };
  for (const k of ALL_PARTS) next[k] = LIVE_PARTS.includes(k) && parts[k];
  return next;
}

/** What goes onto the sticker while the draft is open. */
export function livePreview(draft: MyStyle): MyStyle {
  return { ...draft, parts: onlyLive(draft.parts) };
}

/** Puts the sticker back as it was before the card opened. */
export function restoreStyle(before: StyleValues): MyStyle {
  const parts = Object.fromEntries(ALL_PARTS.map((p) => [p, LIVE_PARTS.includes(p)])) as MyStyle['parts'];
  return { ...before, parts };
}
