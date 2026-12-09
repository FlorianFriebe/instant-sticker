/** "Mülleimer": row texts. */
import { describe, expect, it } from '@jest/globals';
import { daysLeftLabel, trashItemLabel } from '../components/PacksTab/trashLabels';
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
