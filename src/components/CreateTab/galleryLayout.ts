import { Dimensions } from 'react-native';
import { Space } from '../../theme';
import type { GalleryFilter } from '../../types';

export const FILTERS: { id: GalleryFilter; label: string }[] = [
  { id: 'all', label: 'Alle' },
  { id: 'screenshots', label: 'Screenshots' },
  { id: 'animated', label: 'Videos & GIFs' },
  { id: 'favorites', label: 'Favoriten' },
];

export const PAGE_SIZE = 48;
const SCREEN_W = Dimensions.get('window').width;
export const TILE_GAP = 2;
export const TILE_SIZE = Math.floor((SCREEN_W - Space.lg * 2 - TILE_GAP * 2) / 3);

/** "m:ss", at least 0:01. */
export function formatDuration(ms: number): string {
  const totalSec = Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}
