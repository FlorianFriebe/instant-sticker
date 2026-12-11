/** Sticker image URIs: still first frame (for calm lists/paused packs) vs live animated file. */
import type { StickerItemInfo } from '../../types';

type StickerUriLike = Pick<StickerItemInfo, 'fileUri' | 'stillUri' | 'createdAt'>;

/** Live sticker URI (animates for GIF packs). */
export function stickerLiveUri(sticker: StickerUriLike): string {
  return `${sticker.fileUri}?v=${sticker.createdAt}`;
}

/** Static first-frame URI when available, falling back to the sticker file itself. */
export function stickerStillUri(sticker: StickerUriLike): string {
  return `${sticker.stillUri ?? sticker.fileUri}?v=${sticker.createdAt}`;
}

/** Live URI when animated playback is enabled, otherwise the cached still frame. */
export function stickerDisplayUri(sticker: StickerUriLike, playAnimated: boolean): string {
  return playAnimated ? stickerLiveUri(sticker) : stickerStillUri(sticker);
}
