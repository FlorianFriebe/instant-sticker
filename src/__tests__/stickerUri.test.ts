/** Still vs live sticker URIs for calm pack overview cards and GIF Play/Pause. */
import { describe, expect, it } from '@jest/globals';
import { stickerDisplayUri, stickerLiveUri, stickerStillUri } from '../components/PacksTab/stickerUri';

describe('stickerUri', () => {
  const animated = {
    fileUri: 'file:///packs/gif/st_1.webp',
    stillUri: 'file:///cache/sticker_stills/gif/st_1.webp',
    createdAt: 42,
  };
  const staticSticker = {
    fileUri: 'file:///packs/img/st_2.webp',
    createdAt: 99,
  };

  it('prefers stillUri for calm previews and falls back to fileUri for static stickers', () => {
    expect(stickerStillUri(animated)).toBe('file:///cache/sticker_stills/gif/st_1.webp?v=42');
    expect(stickerStillUri(staticSticker)).toBe('file:///packs/img/st_2.webp?v=99');
  });

  it('switches between live and still URIs based on playAnimated', () => {
    expect(stickerLiveUri(animated)).toBe('file:///packs/gif/st_1.webp?v=42');
    expect(stickerDisplayUri(animated, true)).toBe('file:///packs/gif/st_1.webp?v=42');
    expect(stickerDisplayUri(animated, false)).toBe('file:///cache/sticker_stills/gif/st_1.webp?v=42');
  });
});
