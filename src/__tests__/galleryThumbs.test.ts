import { afterEach, describe, expect, it } from '@jest/globals';
import {
  clearDecodedThumbCache,
  createThumbStore,
  isThumbDecoded,
  markThumbDecoded,
  nextThumbBatch,
  normalizeThumbWindow,
  tileDecode,
  tileSource,
} from '../components/CreateTab/galleryThumbs';
import type { GalleryMediaItem } from '../types';

afterEach(() => {
  clearDecodedThumbCache();
});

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
  it('asks for the screen first, then nearest neighbours, skipping asked ones', () => {
    const items = 'abcdefghij'.split('').map(item);
    const ids = (list: GalleryMediaItem[]) => list.map((it) => it.id);
    // On screen: d..f (3..5); e already asked.
    expect(ids(nextThumbBatch(items, new Set(['e']), { first: 3, last: 5 }, 10, 2, 1))).toEqual([
      'd',
      'f',
      'c',
      'g',
      'h',
    ]);
    expect(ids(nextThumbBatch(items, new Set(), { first: 3, last: 5 }, 2, 2, 1))).toEqual(['d', 'e']);
    expect(ids(nextThumbBatch(items, new Set(), { first: 8, last: 9 }, 10, 5, 0))).toEqual(['i', 'j']);
  });
  it('shows the thumbnail, falls back to the photo, or waits', () => {
    expect(tileSource(item('a'), 'file:///t.jpg')).toBe('file:///t.jpg');
    expect(tileSource(item('a'), '')).toBe('content://media/a');
    expect(tileSource(item('a'), undefined)).toBeNull();
  });
  it('decodes a thumbnail once for every size, a full photo only at tile size', () => {
    expect(tileDecode(item('a'), 'file:///t.jpg')).toBe('scale');
    expect(tileDecode(item('a'), 'content://media/a')).toBe('resize');
  });
  it('resets or clamps the viewport window when the list shrinks after a filter switch', () => {
    expect(normalizeThumbWindow({ first: 120, last: 180 }, 20, 24)).toEqual({ first: 0, last: 19 });
    expect(normalizeThumbWindow({ first: 5, last: 40 }, 15, 24)).toEqual({ first: 5, last: 14 });
    expect(normalizeThumbWindow({ first: 0, last: 10 }, 0, 24)).toEqual({ first: 0, last: 23 });
  });
  it('remembers decoded thumbnail URIs so cache hits skip the fade', () => {
    expect(isThumbDecoded('file:///thumb_1.jpg')).toBe(false);
    markThumbDecoded('file:///thumb_1.jpg');
    expect(isThumbDecoded('file:///thumb_1.jpg')).toBe(true);
    clearDecodedThumbCache();
    expect(isThumbDecoded('file:///thumb_1.jpg')).toBe(false);
  });
});

describe('createThumbStore', () => {
  it('tells only the tiles whose thumbnail changed', () => {
    const store = createThumbStore();
    const heard: string[] = [];
    const offA = store.subscribe('a', () => heard.push('a'));
    store.subscribe('b', () => heard.push('b'));
    store.set([['a', 'file://a']]);
    store.set([['a', 'file://a']]);
    expect(heard).toEqual(['a']);
    expect(store.get('a')).toBe('file://a');
    expect(store.get('b')).toBeUndefined();
    offA();
    store.set([['a', ''], ['b', 'file://b']]);
    expect(heard).toEqual(['a', 'b']);
    expect(store.get('a')).toBe('');
  });
});
