import { describe, expect, it } from '@jest/globals';
import { moveBefore } from '../components/PacksTab/reorderMath';

const order = ['a', 'b', 'c', 'd', 'e'];

describe('moveBefore', () => {
  it('moves one sticker in front of another', () => {
    expect(moveBefore(order, ['d'], 'b')).toEqual(['a', 'd', 'b', 'c', 'e']);
    expect(moveBefore(order, ['a'], 'd')).toEqual(['b', 'c', 'a', 'd', 'e']);
  });
  it('moves several, keeping their order', () => {
    expect(moveBefore(order, ['e', 'b'], 'a')).toEqual(['b', 'e', 'a', 'c', 'd']);
  });
  it('moves to the end', () => {
    expect(moveBefore(order, ['a'], null)).toEqual(['b', 'c', 'd', 'e', 'a']);
  });
  it('ignores a target that is moving or unknown', () => {
    expect(moveBefore(order, ['b'], 'b')).toEqual(order);
    expect(moveBefore(order, ['b'], 'x')).toEqual(order);
  });
});
