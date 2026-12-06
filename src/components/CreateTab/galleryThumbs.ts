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

/**
 * How a tile decodes its image. A thumbnail (320 px) is decoded once at its own size, so every
 * grid size and the zoom layer share the same decoded image; only a full photo (no thumbnail)
 * is decoded at tile size, which would otherwise cost a full-resolution decode.
 */
export function tileDecode(item: GalleryMediaItem, source: string): 'resize' | 'scale' {
  return source === item.uri ? 'resize' : 'scale';
}
