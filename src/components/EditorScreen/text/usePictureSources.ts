/** "Text → Sticker → Galerie / Meine Sticker": loads the newest photos or the user's own stickers once, when first shown. */
import { useEffect, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import { ownStickerPictures, type PictureEntry } from './pictureSources';

export type PictureSource = 'gallery' | 'own';

/** How many of the newest gallery items are asked for (videos and GIFs are left out). */
const GALLERY_LIMIT = 90;

async function loadGallery(): Promise<PictureEntry[]> {
  const page = await WaStickerBridge.getGalleryMediaPage('all', false, GALLERY_LIMIT, 0);
  const photos = page.items.filter((i) => i.kind === 'static');
  const thumbs = await WaStickerBridge.getGalleryThumbnails(photos.map((p) => p.uri)).catch(() => []);
  return photos.map((p, i) => ({ key: p.id, uri: p.uri, thumb: thumbs[i] || p.uri }));
}

async function loadOwn(): Promise<PictureEntry[]> {
  return ownStickerPictures(await WaStickerBridge.getPacks());
}

/**
 * Pictures of `source` (null = nothing to load yet). `null` while loading; an error
 * gives an empty list.
 */
export function usePictureSources(source: PictureSource | null) {
  const [lists, setLists] = useState<Partial<Record<PictureSource, PictureEntry[]>>>({});

  useEffect(() => {
    if (!source || lists[source]) return;
    let alive = true;
    (source === 'gallery' ? loadGallery() : loadOwn())
      .catch(() => [])
      .then((list) => {
        if (alive) setLists((prev) => ({ ...prev, [source]: list }));
      });
    return () => {
      alive = false;
    };
  }, [source, lists]);

  return source ? (lists[source] ?? null) : null;
}
