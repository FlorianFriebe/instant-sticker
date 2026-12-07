import { describe, expect, it } from '@jest/globals';
import { emojisForQuery, normalizeWord, suggestEmojis } from '../emoji/emojiKeywords';

import { isStorageLow, stickerEmojis } from '../components/EditorScreen/useStickerExport';

describe('emojiKeywords', () => {
  it('normalizes', () => {
    expect(normalizeWord('  LOL!!  Müde… ')).toBe('lol müde');
  });

  it('suggests from whole words and word starts', () => {
    expect(suggestEmojis('lol')).toEqual(['😂']);
    expect(suggestEmojis('Ich bin so müde')[0]).toBe('😴');
    expect(suggestEmojis('Wir lachen uns tot')).toEqual(expect.arrayContaining(['😂', '💀']));
  });

  it('puts typed emojis first and caps the count', () => {
    expect(suggestEmojis('🔥 lol')[0]).toBe('🔥');
    expect(suggestEmojis('lol tot müde wut danke').length).toBe(3);
  });

  it('finds nothing in unrelated text', () => {
    expect(suggestEmojis('Montag')).toEqual([]);
    expect(suggestEmojis('')).toEqual([]);
  });

  it('finds emojis for a search', () => {
    expect(emojisForQuery('müd')).toEqual(['😴']);
    expect(emojisForQuery('🔥')).toEqual(['🔥']);
    expect(emojisForQuery('x')).toEqual([]);
  });
});

describe('stickerEmojis', () => {
  it('puts the chosen first and caps at 3', () => {
    expect(stickerEmojis('🔥', ['😂', '🔥', '💀', '😴'])).toEqual(['🔥', '😂', '💀']);
    expect(stickerEmojis('😂', [])).toEqual(['😂']);
  });
});

describe('isStorageLow', () => {
  it('knows the native STORAGE_LOW code only', () => {
    expect(isStorageLow({ code: 'STORAGE_LOW', message: 'voll' })).toBe(true);
    expect(isStorageLow({ code: 'CREATE_STICKER_ERR' })).toBe(false);
    expect(isStorageLow(null)).toBe(false);
  });
});
