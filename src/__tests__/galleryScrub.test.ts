import { describe, expect, it } from '@jest/globals';
import { firstIndexAt, monthLabel, scrubFraction, scrubOffset } from '../components/CreateTab/galleryScrub';
import { tileSizeFor, TILE_GAP } from '../components/CreateTab/galleryLayout';

describe('gallery month bar', () => {
  it('puts the thumb by scroll position', () => {
    expect(scrubFraction(0, 1000)).toBe(0);
    expect(scrubFraction(500, 1000)).toBe(0.5);
    expect(scrubFraction(2000, 1000)).toBe(1);
    expect(scrubFraction(10, 0)).toBe(0);
  });

  it('turns a finger on the track into an offset', () => {
    expect(scrubOffset(20, 520, 40, 1000)).toBe(0);
    expect(scrubOffset(260, 520, 40, 1000)).toBe(500);
    expect(scrubOffset(600, 520, 40, 1000)).toBe(1000);
  });

  it('finds the first tile at the top of the view', () => {
    const pitch = tileSizeFor(3, 390) + TILE_GAP;
    expect(firstIndexAt(0, 100, 3, 50, 390)).toBe(0);
    expect(firstIndexAt(100 + pitch * 4 + 1, 100, 3, 50, 390)).toBe(12);
    expect(firstIndexAt(1e6, 100, 3, 50, 390)).toBe(49);
    expect(firstIndexAt(0, 0, 3, 0, 390)).toBe(-1);
  });

  it('names the month', () => {
    expect(monthLabel(new Date(2026, 10, 15).getTime() / 1000)).toBe('November 2026');
  });
});
