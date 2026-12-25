/** Places sticker and card of the save flow on any screen; the card only has two heights (#426). */
import { Space } from '../../theme';

/** Content of the card while choosing (448 on the design phone) and from "Wird erstellt …" on (240). */
const TALL_CONTENT = 400;
const LOW_CONTENT = 192;
export const CARD_TOP = 20;
const CARD_BOTTOM_MIN = 28;
/** On small phones the pack pictures give up to this much height to the sticker above. */
const TALL_GIVE = 56;
/** Large system font: this much of the content is text and grows with it. */
const TALL_TEXT = 76;
const LOW_TEXT = 60;

/** Round buttons of the header and the space around them. */
const HEADER = 68;
/** Kept free under the sticker for the notice "… ist voll". */
export const NOTICE_HEIGHT = 40;
const NOTICE_SPACE = NOTICE_HEIGHT + 25;
/** "Original löschen" under the finished sticker. */
export const PILL_HEIGHT = 44;
const PILL_GAP = 44;
/** The sticker never gets smaller than this just to keep notice or pill beside it; then they overlap it. */
const STICKER_MIN = 120;
const CHOOSE_MAX = 270;
const DONE_MAX = 340;

interface Box {
  /** Left and top edge and side of the square. */
  x: number;
  y: number;
  size: number;
}

export interface SaveFlowLayout {
  header: number;
  cardBottom: number;
  tall: { height: number; content: number; top: number; sticker: Box };
  low: { height: number; content: number; top: number; sticker: Box; pillTop: number };
}

interface SaveFlowArea {
  width: number;
  height: number;
  insetTop: number;
  insetBottom: number;
  /** System font scale as the app shows it (at most MAX_FONT_SCALE). */
  fontScale: number;
}

function stickerBox(width: number, top: number, room: number, below: number, max: number): Box {
  const beside = room - below - Space.xs;
  const free = beside >= STICKER_MIN ? beside : room - Space.lg;
  const size = Math.max(0, Math.floor(Math.min(max, free)));
  const spare = Math.max(0, room - (beside >= STICKER_MIN ? below : 0) - size);
  return { x: Math.round((width - size) / 2), y: Math.round(top + spare / 2), size };
}

export function saveFlowLayout({ width, height, insetTop, insetBottom, fontScale }: SaveFlowArea): SaveFlowLayout {
  const header = insetTop + HEADER;
  const cardBottom = Math.max(CARD_BOTTOM_MIN, insetBottom + Space.lg);
  const grow = Math.max(0, fontScale - 1);
  const fit = (content: number) =>
    Math.max(0, Math.min(content, height - header - CARD_TOP - cardBottom));

  const tallWish = TALL_CONTENT + TALL_TEXT * grow;
  const beforeSticker = height - header - STICKER_MIN - Space.lg - CARD_TOP - cardBottom;
  const tallContent = fit(Math.min(tallWish, Math.max(tallWish - TALL_GIVE, beforeSticker)));
  const tallHeight = CARD_TOP + tallContent + cardBottom;
  const tallTop = height - tallHeight;
  const lowContent = fit(LOW_CONTENT + LOW_TEXT * grow);
  const lowHeight = CARD_TOP + lowContent + cardBottom;
  const lowTop = height - lowHeight;

  const done = stickerBox(width, header, lowTop - header, PILL_GAP + PILL_HEIGHT + CARD_TOP, Math.min(DONE_MAX, width * 0.693));
  return {
    header,
    cardBottom,
    tall: {
      height: tallHeight,
      content: tallContent,
      top: tallTop,
      sticker: stickerBox(width, header, tallTop - header, NOTICE_SPACE, Math.min(CHOOSE_MAX, width * 0.54)),
    },
    low: {
      height: lowHeight,
      content: lowContent,
      top: lowTop,
      sticker: done,
      pillTop: Math.min(done.y + done.size + PILL_GAP, lowTop - PILL_HEIGHT - Space.md),
    },
  };
}

/** Rows of "Wohin damit?" (dp): filter, emoji tag, big button; the rest belongs to the packs. */
const FILTER_ROW = 34;
const EMOJI_ROW = 52;
export const SAVE_BUTTON = 56;
const ROW_GAPS = 3 * 18;
export const PACK_PADDING = 7;
/** Name and count under the pictures at normal font size. */
const PACK_TEXT = 44;
const MOSAIC_MAX = 146;
const MOSAIC_MIN = 40;

/** Side of the 2 × 2 pictures of a pack; shrinks in short windows so the card needs no scrolling. */
export function packMosaic(content: number, fontScale: number): number {
  const strip = content - FILTER_ROW - EMOJI_ROW - SAVE_BUTTON - ROW_GAPS;
  const side = strip - 2 * PACK_PADDING - PACK_TEXT * Math.max(1, fontScale);
  return Math.round(Math.min(MOSAIC_MAX, Math.max(MOSAIC_MIN, side)));
}

const GRID_GAP = 6;

/** Columns (at least 6) and tile side so that all stickers of a full pack fit without scrolling. */
export function replaceGrid(width: number, height: number, count: number): { columns: number; tile: number; gap: number } {
  const tileFor = (columns: number) => Math.floor((width - GRID_GAP * (columns - 1)) / columns);
  let columns = 6;
  const fits = () => {
    const rows = Math.ceil(count / columns);
    return rows * tileFor(columns) + (rows - 1) * GRID_GAP <= height;
  };
  while (columns < count && !fits()) columns += 1;
  return { columns, tile: Math.max(0, tileFor(columns)), gap: GRID_GAP };
}
