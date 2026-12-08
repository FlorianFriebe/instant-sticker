import { describe, expect, it } from '@jest/globals';
import { changesLabel, packChanges, parseSynced } from '../app/waSyncedMath';

describe('waSyncedMath', () => {
  it('reads stored packs and ignores broken data', () => {
    expect(parseSynced('{"p1":["a.webp",3,"b.webp"]}')).toEqual({ p1: ['a.webp', 'b.webp'] });
    expect(parseSynced('kaputt')).toEqual({});
    expect(parseSynced('[1]')).toEqual({});
    expect(parseSynced(null)).toEqual({});
  });

  it('counts new and removed stickers since the last sync', () => {
    expect(packChanges(['a', 'b', 'c', 'd'], ['a', 'b'])).toEqual({ added: 2, removed: 0 });
    expect(packChanges(['a'], ['a', 'b'])).toEqual({ added: 0, removed: 1 });
    expect(packChanges(['a'], undefined)).toBeNull();
  });

  it('says what is missing in WhatsApp', () => {
    expect(changesLabel({ added: 3, removed: 0 })).toBe('3 neue Sticker noch nicht drin');
    expect(changesLabel({ added: 1, removed: 2 })).toBe('1 neuer Sticker noch nicht drin');
    expect(changesLabel({ added: 0, removed: 2 })).toBe('Gelöschte Sticker noch drin');
    expect(changesLabel({ added: 0, removed: 0 })).toBe('');
    expect(changesLabel(null)).toBe('Neue Sticker zu WhatsApp schicken');
  });
});
