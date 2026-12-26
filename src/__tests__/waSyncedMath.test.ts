import { describe, expect, it } from '@jest/globals';
import { changesLabel, packChanges, packWhatsApp, parseSynced, smallPackHint } from '../app/waSyncedMath';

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

  it('says "In WhatsApp" in the pack list only when nothing is known to be missing', () => {
    expect(packWhatsApp(true, 5, { added: 0, removed: 0 })).toEqual({ label: 'In WhatsApp', pending: false });
    expect(packWhatsApp(true, 5, null)).toEqual({ label: 'In WhatsApp', pending: false });
    expect(packWhatsApp(true, 5, { added: 3, removed: 1 })).toEqual({ label: '3 neue fehlen in WhatsApp', pending: true });
    expect(packWhatsApp(true, 5, { added: 1, removed: 0 })).toEqual({ label: '1 neuer fehlt in WhatsApp', pending: true });
    expect(packWhatsApp(true, 5, { added: 0, removed: 2 })).toEqual({ label: 'Gelöschte noch in WhatsApp', pending: true });
    expect(packWhatsApp(false, 5, null)).toEqual({ label: 'Noch nicht in WhatsApp', pending: true });
    expect(packWhatsApp(false, 0, null)).toEqual({ label: 'Noch leer', pending: false });
  });

  it('explains the grey placeholders of a small pack', () => {
    expect(smallPackHint(1)).toContain('mindestens 3 Sticker');
    expect(smallPackHint(2)).not.toBe('');
    expect(smallPackHint(0)).toBe('');
    expect(smallPackHint(3)).toBe('');
  });
});
