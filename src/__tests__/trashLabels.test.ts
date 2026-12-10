/** "Mülleimer": row texts. */
import { describe, expect, it } from '@jest/globals';
import { daysLeftLabel, packDeleteText, trashItemLabel } from '../components/PacksTab/trashLabels';
import type { TrashItem } from '../types';

const base: TrashItem = {
  id: 't1',
  kind: 'pack',
  packId: 'p1',
  packName: 'Katzen',
  animated: false,
  deletedAt: 0,
  daysLeft: 30,
  stickerCount: 12,
  previewUri: null,
};

describe('trashLabels', () => {
  it('counts the days down', () => {
    expect(daysLeftLabel(30)).toBe('noch 30 Tage');
    expect(daysLeftLabel(1)).toBe('noch 1 Tag');
    expect(daysLeftLabel(0)).toBe('wird heute gelöscht');
  });

  it('labels packs and stickers', () => {
    expect(trashItemLabel(base)).toEqual({ title: 'Katzen', subtitle: 'Pack · 12 Sticker · noch 30 Tage' });
    expect(trashItemLabel({ ...base, stickerCount: 1, packName: '' }).title).toBe('Pack');
    expect(trashItemLabel({ ...base, kind: 'sticker', daysLeft: 2 })).toEqual({
      title: 'Sticker',
      subtitle: 'aus „Katzen“ · noch 2 Tage',
    });
  });
});

describe('packDeleteText', () => {
  it('says the pack goes to the trash, not away for good', () => {
    const t = packDeleteText([{ name: 'Katzen', realStickerCount: 12 }]);
    expect(t.title).toBe('Pack löschen?');
    expect(t.message).toBe('„Katzen“ mit allen 12 Stickern kommt in den Mülleimer. Im Mülleimer kannst du es 30 Tage lang zurückholen.');
    expect(t.confirm).toBe('In den Mülleimer');
    expect(t.message).not.toContain('dauerhaft');
  });

  it('handles one sticker and empty packs', () => {
    expect(packDeleteText([{ name: 'A', realStickerCount: 1 }]).message).toContain('„A“ mit seinem Sticker kommt');
    expect(packDeleteText([{ name: 'A', realStickerCount: 0 }]).message).toContain('„A“ kommt in den');
  });

  it('counts several packs together', () => {
    const t = packDeleteText([
      { name: 'A', realStickerCount: 3 },
      { name: 'B', realStickerCount: 4 },
    ]);
    expect(t.title).toBe('2 Packs löschen?');
    expect(t.message).toBe('Die 2 Packs mit zusammen 7 Stickern kommen in den Mülleimer. Im Mülleimer kannst du sie 30 Tage lang zurückholen.');
  });
});
