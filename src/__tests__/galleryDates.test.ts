import { describe, expect, it } from '@jest/globals';
import { labelOf, rangeOf, recentMonths, sameChoice } from '../components/CreateTab/galleryDates';

const now = new Date(2026, 11, 5, 15, 30); // 5 Dec 2026, local time
const sec = (d: Date) => Math.floor(d.getTime() / 1000);

describe('gallery dates', () => {
  it('has no limit for all', () => {
    expect(rangeOf({ kind: 'all' }, now)).toBeNull();
  });

  it('starts today at midnight', () => {
    expect(rangeOf({ kind: 'today' }, now)).toEqual({ fromSec: sec(new Date(2026, 11, 5)), toSec: 0 });
  });

  it('covers yesterday only', () => {
    expect(rangeOf({ kind: 'yesterday' }, now)).toEqual({
      fromSec: sec(new Date(2026, 11, 4)),
      toSec: sec(new Date(2026, 11, 5)),
    });
  });

  it('7 days include today', () => {
    expect(rangeOf({ kind: 'week' }, now)?.fromSec).toBe(sec(new Date(2026, 10, 29)));
  });

  it('a month runs to the first of the next', () => {
    expect(rangeOf({ kind: 'month', year: 2026, month: 10 }, now)).toEqual({
      fromSec: sec(new Date(2026, 10, 1)),
      toSec: sec(new Date(2026, 11, 1)),
    });
    expect(labelOf({ kind: 'month', year: 2026, month: 10 })).toBe('November 2026');
  });

  it('lists recent months newest first, across the year', () => {
    const m = recentMonths(now, 13);
    expect(m[0]).toEqual({ year: 2026, month: 11, label: 'Dez 26' });
    expect(m[12]).toEqual({ year: 2025, month: 11, label: 'Dez 25' });
  });

  it('compares choices', () => {
    expect(sameChoice({ kind: 'today' }, { kind: 'today' })).toBe(true);
    expect(sameChoice({ kind: 'month', year: 2026, month: 1 }, { kind: 'month', year: 2026, month: 2 })).toBe(false);
  });
});
