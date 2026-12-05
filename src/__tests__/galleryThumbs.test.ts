import { describe, expect, it } from '@jest/globals';
import { missingThumbs, tileSource } from '../components/CreateTab/galleryThumbs';
import type { GalleryMediaItem } from '../types';

const item = (id: string): GalleryMediaItem => ({
  id,
  uri: `content://media/${id}`,
  kind: 'static',
  width: 100,
  height: 100,
  durationMs: 0,
  dateAddedSec: 0,
  isFavorite: false,
  mimeType: 'image/jpeg',
  displayName: `${id}.jpg`,
});

describe('gallery thumbnails', () => {
  it('asks only for new items, in order', () => {
    const items = [item('a'), item('b'), item('c')];
    expect(missingThumbs(items, new Set(['b'])).map((it) => it.id)).toEqual(['a', 'c']);
  });
  it('shows the thumbnail, falls back to the photo, or waits', () => {
    expect(tileSource(item('a'), 'file:///t.jpg')).toBe('file:///t.jpg');
    expect(tileSource(item('a'), '')).toBe('content://media/a');
    expect(tileSource(item('a'), undefined)).toBeNull();
  });
});
