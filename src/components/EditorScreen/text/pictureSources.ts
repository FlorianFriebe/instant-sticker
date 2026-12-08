/** Pictures that can go on a sticker like an emoji: the list of the user's own stickers (no React). */
import type { StickerPackInfo } from '../../../types';

/** One tile of the picture grid: what is placed (`uri`) and what the tile shows (`thumb`). */
export interface PictureEntry {
  key: string;
  uri: string;
  thumb: string;
}

/** Every real sticker of every pack, newest first, each file once. */
export function ownStickerPictures(packs: StickerPackInfo[]): PictureEntry[] {
  const seen = new Set<string>();
  return packs
    .flatMap((p) => p.stickers.filter((s) => !s.isPlaceholder).map((s) => ({ s, pack: p.identifier })))
    .sort((a, b) => b.s.createdAt - a.s.createdAt)
    .filter(({ s }) => {
      if (seen.has(s.fileUri)) return false;
      seen.add(s.fileUri);
      return true;
    })
    .map(({ s, pack }) => ({ key: `${pack}/${s.fileName}`, uri: s.fileUri, thumb: s.fileUri }));
}
