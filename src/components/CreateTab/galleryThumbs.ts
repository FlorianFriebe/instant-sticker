import type { GalleryMediaItem } from '../../types';

/** Items whose thumbnail has not been asked for yet, in grid order. */
export function missingThumbs(items: readonly GalleryMediaItem[], asked: ReadonlySet<string>): GalleryMediaItem[] {
  return items.filter((it) => !asked.has(it.id));
}

/**
 * What a tile shows: the thumbnail, the photo itself when Android had none (""),
 * or nothing yet (null) while the thumbnail is still loading.
 */
export function tileSource(item: GalleryMediaItem, thumb: string | undefined): string | null {
  if (thumb === undefined) return null;
  return thumb === '' ? item.uri : thumb;
}
