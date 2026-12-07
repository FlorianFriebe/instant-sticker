/** Rules of the share sheet: which files go, labels, hints and shortcut presets. */
import { describe, expect, it } from '@jest/globals';
import {
  effectivePackMode,
  gallerySavedText,
  importSteps,
  mainLabel,
  sendsSingleFiles,
  shareHint,
  sheetTitle,
  shortcutPreset,
  stepsSeenKey,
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
    expect(mainLabel('gallery', 1, false)).toBe('In Galerie sichern');
    expect(mainLabel('gallery', 4, false)).toBe('4 in Galerie sichern');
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
    expect(shareHint(one, 'stickers', 'gif', 'more', 1)).toMatch(/animiert/);
    expect(shareHint(one, 'stickers', 'image', 'more', 1)).toBe('Das erste Bild als PNG.');
    expect(shareHint(some, 'stickers', 'image', 'more', 2)).toMatch(/Jeweils/);
    expect(shareHint(one, 'stickers', 'sticker', 'whatsapp', 1)).toMatch(/als Sticker an/);
    expect(shareHint(some, 'stickers', 'sticker', 'whatsapp', 2)).toMatch(/einzelne Bilder/);
  });

  it('counts saved stickers', () => {
    expect(gallerySavedText(1)).toBe('In der Galerie gesichert');
    expect(gallerySavedText(5)).toBe('5 Sticker in der Galerie gesichert');
  });

  it('opens shortcuts with matching presets and steps', () => {
    expect(shortcutPreset('telegram')).toEqual({ dest: 'telegram', packMode: 'telegram', format: 'sticker' });
    expect(shortcutPreset('gallery').dest).toBe('gallery');
    expect(shortcutPreset('other').format).toBe('gif');
    for (const kind of ['telegram', 'gallery', 'other'] as const) {
      expect(importSteps(kind).length).toBeGreaterThan(1);
      expect(stepsSeenKey(kind)).toBe(`exportStepsSeen.${kind}`);
    }
  });
});
