/** Pure order operations of the animation order sheet. */
import { describe, expect, it } from '@jest/globals';
import {
  dropIndex,
  moveActions,
  moveById,
  moveByOffset,
  orderBlockedHint,
  orderByIds,
  removeById,
} from '../components/CreateTab/animationOrder';

describe('moveById', () => {
  it('moves forward and backward, keeping the others in order', () => {
    expect(moveById(['a', 'b', 'c', 'd'], 'a', 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveById(['a', 'b', 'c', 'd'], 'd', 0)).toEqual(['d', 'a', 'b', 'c']);
  });
  it('clamps the target and ignores unknown ids', () => {
    expect(moveById(['a', 'b'], 'a', 9)).toEqual(['b', 'a']);
    expect(moveById(['a', 'b'], 'b', -3)).toEqual(['b', 'a']);
    expect(moveById(['a', 'b'], 'x', 0)).toEqual(['a', 'b']);
  });
  it('does not change the input', () => {
    const ids = ['a', 'b', 'c'];
    moveById(ids, 'a', 2);
    expect(ids).toEqual(['a', 'b', 'c']);
  });
});

describe('moveByOffset', () => {
  it('steps one place and stops at the ends', () => {
    expect(moveByOffset(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
    expect(moveByOffset(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'c', 'b']);
    expect(moveByOffset(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c']);
    expect(moveByOffset(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c']);
  });
});

describe('removeById / orderByIds', () => {
  it('removes one id and renumbers by position', () => {
    expect(removeById(['a', 'b', 'c'], 'b')).toEqual(['a', 'c']);
  });
  it('orders items by ids and skips unknown ones', () => {
    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(orderByIds(items, ['c', 'x', 'a']).map((i) => i.id)).toEqual(['c', 'a']);
  });
});

describe('dropIndex', () => {
  it('rounds the drag distance to slots and clamps', () => {
    expect(dropIndex(2, 0, 70, 5)).toBe(2);
    expect(dropIndex(2, 40, 70, 5)).toBe(3);
    expect(dropIndex(2, -150, 70, 5)).toBe(0);
    expect(dropIndex(2, 900, 70, 5)).toBe(4);
    expect(dropIndex(2, 100, 0, 5)).toBe(2);
  });
});

describe('moveActions / orderBlockedHint', () => {
  it('offers only possible moves', () => {
    expect(moveActions(0, 3)).toEqual({ front: false, back: true });
    expect(moveActions(2, 3)).toEqual({ front: true, back: false });
    expect(moveActions(1, 3)).toEqual({ front: true, back: true });
  });
  it('explains fewer than 2 photos', () => {
    expect(orderBlockedHint(1)).toMatch(/mindestens 2/);
    expect(orderBlockedHint(2)).toBeNull();
  });
});
