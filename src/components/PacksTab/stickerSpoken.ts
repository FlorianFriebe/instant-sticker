/** What TalkBack says and offers for a sticker in a pack: its place, emojis and the two moves in the order. */
import type { StickerItemInfo } from '../../types';

/** "Sticker 3 von 18, 😂 🔥, mit Ton". */
export function stickerSpokenName(st: Pick<StickerItemInfo, 'emojis' | 'hasSound'>, index: number, count: number): string {
  const parts = [`Sticker ${index + 1} von ${count}`, (st.emojis ?? []).join(' '), st.hasSound ? 'mit Ton' : ''];
  return parts.filter(Boolean).join(', ');
}

/** The moves that are possible from this place. */
export function stickerMoveActions(index: number, count: number): { name: string; label: string }[] {
  return [
    ...(index > 0 ? [{ name: 'front', label: 'Nach vorne' }] : []),
    ...(index < count - 1 ? [{ name: 'back', label: 'Nach hinten' }] : []),
  ];
}

export function moveOfAction(name: string): -1 | 1 | null {
  if (name === 'front') return -1;
  return name === 'back' ? 1 : null;
}
