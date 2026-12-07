import { describe, expect, it } from '@jest/globals';
import {
  ALL_EMOJIS,
  emojisInGroup,
  foldWord,
  MAX_RECENT_EMOJIS,
  rememberEmoji,
  searchEmojis,
} from '../components/EditorScreen/text/emojiSearch';

describe('emoji data', () => {
  it('has the full list with German words', () => {
    expect(ALL_EMOJIS.length).toBeGreaterThan(1800);
    expect(ALL_EMOJIS.find((e) => e.emoji === '🐱')?.words).toContain('Katze');
  });
});

describe('searchEmojis', () => {
  it('finds by name and tags, best match first', () => {
    const cats = searchEmojis('katze').map((e) => e.emoji);
    expect(cats).toContain('🐱');
    expect(cats).toContain('🐈');
    expect(searchEmojis('pizza')[0]?.emoji).toBe('🍕');
  });
  it('folds umlauts both ways', () => {
    expect(foldWord('Käse')).toBe(foldWord('kaese'));
    expect(searchEmojis('kase').map((e) => e.emoji)).toContain('🧀');
  });
  it('needs every word to match', () => {
    const hits = searchEmojis('herz rot').map((e) => e.emoji);
    expect(hits).toContain('❤️');
    expect(hits).not.toContain('🐱');
  });
  it('is empty for an empty query', () => {
    expect(searchEmojis('   ')).toEqual([]);
  });
});

describe('groups and recent', () => {
  it('filters by group', () => {
    expect(emojisInGroup(4).some((e) => e.emoji === '🍕')).toBe(true);
  });
  it('keeps recent emojis unique and short', () => {
    expect(rememberEmoji(['😂', '🔥'], '🔥')).toEqual(['🔥', '😂']);
    const many = Array.from({ length: 40 }, (_, i) => String(i));
    expect(rememberEmoji(many, 'x')).toHaveLength(MAX_RECENT_EMOJIS);
  });
});
