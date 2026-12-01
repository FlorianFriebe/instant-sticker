import { Colors } from '../../theme';
import type {
  AspectLock,
  BorderStyle,
  MemeFont,
  MemeTextBox,
  MemeTextStyle,
  OutlineWidth,
} from '../../types';

export type EditorMode = 'crop' | 'style' | 'text' | 'cutout' | 'trim';

const MODE_LABELS: Record<EditorMode, string> = {
  crop: 'Zuschnitt',
  style: 'Stil',
  text: 'Text',
  cutout: 'Freistellen',
  trim: 'Trimmen',
};

export const modeLabel = (mode: EditorMode): string => MODE_LABELS[mode];

export const FORMAT_OPTIONS: { label: string; value: AspectLock }[] = [
  { label: 'Frei', value: 'free' },
  { label: '1:1', value: '1:1' },
  { label: '4:5', value: '4:5' },
  { label: '16:9', value: '16:9' },
];

export const CORNER_OPTIONS: { id: string; label: string; value: number; iconRadius: number }[] = [
  { id: 'sharp', label: 'Eckig', value: 0, iconRadius: 0 },
  { id: 'soft', label: 'Leicht', value: 0.06, iconRadius: 2.5 },
  { id: 'tiktok', label: 'TikTok', value: 0.105, iconRadius: 4.5 },
  { id: 'round', label: 'Rund', value: 0.18, iconRadius: 7 },
  { id: 'pill', label: 'Kreis', value: 0.3, iconRadius: 10 },
];

/** Quick colour swatches next to "Eigene" (sticker colours, not UI theme colours). */
export const SWATCH_COLORS: { label: string; hex: string }[] = [
  { label: 'Weiß', hex: '#FFFFFF' },
  { label: 'Schwarz', hex: '#111111' },
  { label: 'Orange', hex: '#FF6117' },
  { label: 'Gelb', hex: '#FFD21F' },
];

export const FONT_OPTIONS: { label: string; value: MemeFont }[] = [
  { label: 'Meme', value: 'meme' },
  { label: 'Klar', value: 'klar' },
  { label: 'Serif', value: 'serif' },
  { label: 'Hand', value: 'hand' },
];

export const OUTLINE_WIDTH_OPTIONS: { label: string; value: Exclude<OutlineWidth, 'none'> }[] = [
  { label: 'Dünn', value: 'thin' },
  { label: 'Mittel', value: 'medium' },
  { label: 'Dick', value: 'thick' },
];

/** Classic meme look: white caps with a thick black outline. */
export const DEFAULT_TEXT_STYLE: MemeTextStyle = {
  font: 'meme',
  color: '#FFFFFF',
  outlineColor: '#000000',
  outlineWidth: 'thick',
  bold: true,
  italic: false,
  underline: false,
  strike: false,
  caps: true,
};

/** Tempo slider range; double tap resets to 1×. */
export const SPEED_MIN = 0.5;
export const SPEED_MAX = 2;
export const SPEED_STEP = 0.05;
export const SPEED_TICKS = [0.5, 1, 1.5, 2];


/** Default positions of the two meme texts (centre, fraction of the sticker). */
export const DEFAULT_TOP_BOX: MemeTextBox = { x: 0.5, y: 0.14, scale: 1 };
export const DEFAULT_BOTTOM_BOX: MemeTextBox = { x: 0.5, y: 0.86, scale: 1 };

/**
 * Sticker outline around a cut-out, as drawn natively: colour from the border
 * setting ("Ohne" falls back to white), radius 9 px or 14 px with thick border.
 */
export function subjectOutlinePreview(
  borderStyle: BorderStyle,
  borderColor: string,
  borderWidthPx: number
): { color: string; radius512: number } {
  const color =
    borderStyle === 'black'
      ? Colors.stickerBorderBlack
      : borderStyle === 'custom'
      ? borderColor
      : Colors.stickerBorderWhite;
  return { color, radius512: borderWidthPx >= 16 ? 14 : 9 };
}
