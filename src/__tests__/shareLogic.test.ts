/** Rules of the share sheet: which files go, labels, hints and the ways a pack goes to each app. */
import { describe, expect, it } from '@jest/globals';
import {
  effectivePackMode,
  formatsFor,
  gallerySavedText,
  mainLabel,
  sendsSingleFiles,
  shareHint,
  sheetTitle,
  packModeAfterDest,
  packModesFor,
  subjectFiles,
} from '../components/share/shareLogic';
import type { ShareSubject } from '../types';

const pack: ShareSubject = { kind: 'pack' };
const one: ShareSubject = { kind: 'sticker', fileName: 'a.webp' };
const some: ShareSubject = { kind: 'selection', fileNames: ['a.webp', 'b.webp'] };

describe('shareLogic', () => {
  it('shares the chosen files', () => {
    const all = ['a.webp', 'b.webp', 'c.webp'];
    expect(subjectFiles(one, all)).toEqual(['a.webp']);
    expect(subjectFiles(some, all)).toEqual(['a.webp', 'b.webp']);
    expect(subjectFiles(pack, all)).toEqual(all);
  });

  it('offers audio video only when every selected sticker has a valid sound', () => {
    const stickers = ['a.webp', 'b.webp'].map((fileName, index) => ({
      fileName, fileUri: '', emojis: [], sizeBytes: 0, createdAt: 0, isPlaceholder: false, hasSound: index === 0,
    }));
    expect(formatsFor(['a.webp'], stickers)).toContain('soundVideo');
    expect(formatsFor(['b.webp'], stickers)).not.toContain('soundVideo');
    expect(formatsFor(['a.webp', 'b.webp'], stickers)).not.toContain('soundVideo');
    expect(formatsFor([], stickers)).not.toContain('soundVideo');
  });

  it('titles the sheet by what is shared', () => {
    expect(sheetTitle(pack, 3)).toBe('Pack teilen');
    expect(sheetTitle(one, 1)).toBe('Sticker teilen');
    expect(sheetTitle(some, 2)).toBe('2 Sticker teilen');
  });

  it('sends single stickers to the gallery even for a pack file', () => {
    expect(effectivePackMode('packFile', 'gallery')).toBe('stickers');
    expect(effectivePackMode('packFile', 'more')).toBe('packFile');
    expect(sendsSingleFiles(pack, 'packFile', 'gallery')).toBe(true);
    expect(sendsSingleFiles(pack, 'packFile', 'more')).toBe(false);
    expect(sendsSingleFiles(one, 'packFile', 'more')).toBe(true);
  });

  it('labels the main button per destination', () => {
    expect(mainLabel('gallery', 1, false)).toBe('In Galerie speichern');
    expect(mainLabel('gallery', 4, false)).toBe('4 in Galerie speichern');
    expect(mainLabel('whatsapp', 1, false)).toBe('An WhatsApp senden');
    expect(mainLabel('telegram', 1, false)).toBe('An Telegram senden');
    expect(mainLabel('more', 1, true)).toBe('Pack-Datei teilen');
    expect(mainLabel('more', 1, false)).toBe('Mit anderer App teilen');
    expect(mainLabel('more', 1, false, true)).toBe('In Telegram übernehmen');
  });

  it('explains what arrives', () => {
    expect(shareHint(pack, 'packFile', 'sticker', 'more', 3)).toMatch(/ganze Pack/);
    expect(shareHint(pack, 'telegram', 'sticker', 'telegram', 3)).toMatch(/Telegram/);
    expect(shareHint(pack, 'gifZip', 'gif', 'more', 3)).toMatch(/ZIP/);
    expect(shareHint(one, 'stickers', 'sticker', 'gallery', 1)).toMatch(/Als Sticker im Ordner/);
    expect(shareHint(some, 'stickers', 'image', 'gallery', 2)).toMatch(/Als Bilder/);
    expect(shareHint(one, 'stickers', 'gif', 'more', 1)).toMatch(/Ziel-App/);
    expect(shareHint(one, 'stickers', 'image', 'more', 1)).toBe('Das erste Bild als PNG.');
    expect(shareHint(some, 'stickers', 'image', 'more', 2)).toMatch(/Jeweils/);
    expect(shareHint(one, 'stickers', 'sticker', 'whatsapp', 1)).toMatch(/Pack zu WhatsApp hinzufügen/);
    expect(shareHint(some, 'stickers', 'sticker', 'whatsapp', 2)).toMatch(/WebP-Datei/);
    expect(shareHint(one, 'stickers', 'sticker', 'telegram', 1)).toBe('Als WebP-Datei.');
  });

  it('counts saved stickers', () => {
    expect(gallerySavedText(1)).toBe('In der Galerie gespeichert');
    expect(gallerySavedText(5)).toBe('5 Sticker in der Galerie gespeichert');
  });

  it('offers each app only the ways it takes, Telegram once', () => {
    expect(packModesFor('whatsapp')).toEqual(['packFile', 'stickers']);
    expect(packModesFor('telegram')).toEqual(['telegram', 'stickers']);
    expect(packModesFor('gallery')).toEqual(['stickers']);
    expect(packModesFor('more')).toEqual(['packFile', 'gifZip', 'stickers']);
    for (const d of ['whatsapp', 'gallery', 'more'] as const) expect(packModesFor(d)).not.toContain('telegram');
  });

  it('keeps the way when the new app takes it', () => {
    expect(packModeAfterDest('stickers', 'telegram')).toBe('stickers');
    expect(packModeAfterDest('telegram', 'whatsapp')).toBe('packFile');
    expect(packModeAfterDest('gifZip', 'gallery')).toBe('stickers');
    expect(packModeAfterDest('packFile', 'telegram')).toBe('telegram');
  });
});
