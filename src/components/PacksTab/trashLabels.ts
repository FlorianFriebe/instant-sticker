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

/** Line on the trash tile: "3 Sticker, 30 Tage lang"; "2 Packs …" or "4 Dinge …" when packs are in it. */
export function trashSummary(items: Pick<TrashItem, 'kind'>[]): string {
  const n = items.length;
  const packs = items.filter((i) => i.kind === 'pack').length;
  const what = packs === 0 ? 'Sticker' : packs < n ? 'Dinge' : n === 1 ? 'Pack' : 'Packs';
  return `${n} ${what}, 30 Tage lang`;
}

/** Title, text and button before something leaves the trash for good. */
export function trashDeleteText(items: TrashItem[]): { title: string; message: string; confirm: string } {
  const gone = 'Das lässt sich nicht rückgängig machen.';
  const item = items[0];
  if (items.length === 1 && item) {
    const what =
      item.kind === 'pack' ? `Das Pack „${item.packName || 'Pack'}“` : `Der Sticker aus „${item.packName}“`;
    return { title: 'Endgültig löschen?', message: `${what} ist dann für immer weg. ${gone}`, confirm: 'Endgültig löschen' };
  }
  const packs = items.filter((i) => i.kind === 'pack').length;
  const stickers = items.length - packs;
  const parts = [
    packs > 0 ? (packs === 1 ? '1 Pack' : `${packs} Packs`) : '',
    stickers > 0 ? (stickers === 1 ? '1 einzelner Sticker' : `${stickers} einzelne Sticker`) : '',
  ].filter(Boolean);
  return {
    title: 'Mülleimer leeren?',
    message: `${parts.join(' und ')} sind dann für immer weg. ${gone}`,
    confirm: 'Alles endgültig löschen',
  };
}

/** Title, text and button of the "delete packs" question: packs go to the trash, not away for good. */
export function packDeleteText(packs: { name: string; realStickerCount: number }[]): {
  title: string;
  message: string;
  confirm: string;
} {
  const stickers = packs.reduce((sum, p) => sum + p.realStickerCount, 0);
  const back = `Im Mülleimer kannst du ${packs.length === 1 ? 'es' : 'sie'} 30 Tage lang zurückholen.`;
  const p = packs[0];
  if (packs.length === 1 && p) {
    const what =
      p.realStickerCount === 0
        ? `„${p.name}“ kommt`
        : p.realStickerCount === 1
          ? `„${p.name}“ mit seinem Sticker kommt`
          : `„${p.name}“ mit allen ${p.realStickerCount} Stickern kommt`;
    return { title: 'Pack löschen?', message: `${what} in den Mülleimer. ${back}`, confirm: 'In den Mülleimer' };
  }
  const what = stickers > 0 ? `Die ${packs.length} Packs mit zusammen ${stickers} Stickern kommen` : `Die ${packs.length} Packs kommen`;
  return { title: `${packs.length} Packs löschen?`, message: `${what} in den Mülleimer. ${back}`, confirm: 'In den Mülleimer' };
}
