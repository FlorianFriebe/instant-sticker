import { describe, expect, it } from '@jest/globals';
import { gridPlaceAt, moveTo } from '../components/PacksTab/reorderMath';

const order = ['a', 'b', 'c', 'd', 'e'];

describe('moveTo', () => {
  it('moves one sticker to a new place', () => {
    expect(moveTo(order, ['d'], 1)).toEqual(['a', 'd', 'b', 'c', 'e']);
    expect(moveTo(order, ['a'], 2)).toEqual(['b', 'c', 'a', 'd', 'e']);
    expect(moveTo(order, ['c'], 2)).toEqual(order);
  });
  it('moves several together, keeping their order', () => {
    expect(moveTo(order, ['e', 'b'], 0)).toEqual(['b', 'e', 'a', 'c', 'd']);
  });
  it('clamps to the ends and ignores unknown stickers', () => {
    expect(moveTo(order, ['a'], 99)).toEqual(['b', 'c', 'd', 'e', 'a']);
    expect(moveTo(order, ['e'], -3)).toEqual(['e', 'a', 'b', 'c', 'd']);
    expect(moveTo(order, ['x'], 0)).toEqual(order);
  });
});

describe('gridPlaceAt', () => {
  const g = { columns: 4, tile: 80, gap: 8, leading: 1, count: 9 };
  it('finds the place under the finger, skipping "+ Neu"', () => {
    expect(gridPlaceAt(100, 10, g)).toBe(0);
    expect(gridPlaceAt(10, 100, g)).toBe(3);
    expect(gridPlaceAt(84, 10, g)).toBe(0);
  });
  it('clamps to the first and last place', () => {
    expect(gridPlaceAt(10, 10, g)).toBe(0);
    expect(gridPlaceAt(500, 900, g)).toBe(8);
    expect(gridPlaceAt(-1, 10, g)).toBeNull();
    expect(gridPlaceAt(10, 10, { ...g, count: 0 })).toBeNull();
  });
});
