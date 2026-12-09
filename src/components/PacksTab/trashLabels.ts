/** "Mülleimer": title and subtitle of one row (pure, tested). */
import type { TrashItem } from '../../types';

/** "noch 30 Tage", "noch 1 Tag", "heute weg". */
export function daysLeftLabel(days: number): string {
  if (days <= 0) return 'wird heute gelöscht';
  return days === 1 ? 'noch 1 Tag' : `noch ${days} Tage`;
}

export function trashItemLabel(item: TrashItem): { title: string; subtitle: string } {
  if (item.kind === 'pack') {
    const count = item.stickerCount === 1 ? '1 Sticker' : `${item.stickerCount} Sticker`;
    return { title: item.packName || 'Pack', subtitle: `Pack · ${count} · ${daysLeftLabel(item.daysLeft)}` };
  }
  return { title: 'Sticker', subtitle: `aus „${item.packName}“ · ${daysLeftLabel(item.daysLeft)}` };
}
