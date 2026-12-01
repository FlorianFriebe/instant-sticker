import type { AspectLock, BorderStyle, TextSizePreset } from '../../types';

export type EditorMode = 'crop' | 'style' | 'text' | 'trim';

const MODE_LABELS: Record<EditorMode, string> = {
  crop: 'Zuschnitt',
  style: 'Stil',
  text: 'Text',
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

export const BORDER_OPTIONS: { label: string; value: BorderStyle }[] = [
  { label: 'Aus', value: 'none' },
  { label: 'Weiß', value: 'white' },
  { label: 'Schwarz', value: 'black' },
];

/** Tempo slider range; double tap resets to 1×. */
export const SPEED_MIN = 0.5;
export const SPEED_MAX = 2;
export const SPEED_STEP = 0.05;
export const SPEED_TICKS = [0.5, 1, 1.5, 2];

export const TEXT_SIZE_MAP: Record<TextSizePreset, number> = {
  S: 0.8,
  M: 1.0,
  L: 1.3,
};
