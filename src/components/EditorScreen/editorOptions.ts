import type { AspectLock, BorderStyle, TextSizePreset } from '../../types';

export type EditorMode = 'crop' | 'style' | 'text' | 'trim';

export const FORMAT_OPTIONS: { label: string; value: AspectLock }[] = [
  { label: 'Frei', value: 'free' },
  { label: '1:1', value: '1:1' },
  { label: '4:5', value: '4:5' },
  { label: '16:9', value: '16:9' },
];

export const CORNER_OPTIONS: { id: string; value: number; iconRadius: number }[] = [
  { id: 'sharp', value: 0, iconRadius: 0 },
  { id: 'soft', value: 0.06, iconRadius: 2.5 },
  { id: 'tiktok', value: 0.105, iconRadius: 4.5 },
  { id: 'round', value: 0.18, iconRadius: 7 },
  { id: 'pill', value: 0.3, iconRadius: 10 },
];

export const BORDER_OPTIONS: { label: string; value: BorderStyle }[] = [
  { label: 'Aus', value: 'none' },
  { label: 'Weiß', value: 'white' },
  { label: 'Schwarz', value: 'black' },
];

export const SPEED_OPTIONS: { label: string; value: number }[] = [
  { label: '0.5×', value: 0.5 },
  { label: '1×', value: 1.0 },
  { label: '1.5×', value: 1.5 },
  { label: '2×', value: 2.0 },
];

export const TEXT_SIZE_MAP: Record<TextSizePreset, number> = {
  S: 0.8,
  M: 1.0,
  L: 1.3,
};
