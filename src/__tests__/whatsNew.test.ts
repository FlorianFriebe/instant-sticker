import { describe, expect, it } from '@jest/globals';
import { WHATS_NEW, type WhatsNewEntry } from '../whatsNew/notes';
import { MAX_ITEMS, latestId, parseSeenId, unseenItems } from '../whatsNew/whatsNewLogic';

const entries: WhatsNewEntry[] = [
  { id: 1, date: '2026-12-01', items: ['a'] },
  { id: 2, date: '2026-12-02', items: ['b', 'c'] },
  { id: 3, date: '2026-12-03', items: ['d'] },
];

describe('whatsNew logic', () => {
  it('finds the newest id', () => {
    expect(latestId(entries)).toBe(3);
    expect(latestId([])).toBe(0);
  });

  it('reads the saved id', () => {
    expect(parseSeenId(null)).toBeNull();
    expect(parseSeenId('2')).toBe(2);
    expect(parseSeenId('x')).toBeNull();
    expect(parseSeenId('-1')).toBeNull();
  });

  it('shows only what is new since the last note, newest first', () => {
    expect(unseenItems(entries, 1, false)).toEqual(['d', 'b', 'c']);
    expect(unseenItems(entries, 3, false)).toEqual([]);
  });

  it('shows nothing on a fresh install, the newest entries after the first update', () => {
    expect(unseenItems(entries, null, true)).toEqual([]);
    expect(unseenItems(entries, null, false)).toEqual(['d', 'b', 'c', 'a']);
  });

  it('stays compact after skipping many versions', () => {
    const many = Array.from({ length: 10 }, (_, i) => ({ id: i + 1, date: '', items: [`n${i}`] }));
    expect(unseenItems(many, 0, false)).toHaveLength(MAX_ITEMS);
    expect(unseenItems(many, 0, false)[0]).toBe('n9');
  });
});

describe('whatsNew notes', () => {
  it('has ids that grow by one', () => {
    WHATS_NEW.forEach((e, i) => expect(e.id).toBe(i + 1));
  });

  it('keeps every entry short', () => {
    for (const e of WHATS_NEW) {
      expect(e.items.length).toBeGreaterThanOrEqual(1);
      expect(e.items.length).toBeLessThanOrEqual(3);
      expect(e.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const item of e.items) {
        expect(item.length).toBeLessThanOrEqual(80);
      }
    }
    const all = WHATS_NEW.flatMap((e) => e.items);
    expect(new Set(all).size).toBe(all.length);
  });

  it('shows umlauts as written (no broken characters from a wrong file encoding)', () => {
    for (const item of WHATS_NEW.flatMap((e) => e.items)) {
      expect(item).not.toContain('\uFFFD');
    }
  });
});
