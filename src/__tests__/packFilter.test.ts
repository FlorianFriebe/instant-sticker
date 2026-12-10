/** Packs filter row: kinds and layout. */
import { describe, expect, it } from '@jest/globals';
import { emptyFilterText, filterPacks, packLayoutFor } from '../components/PacksTab/packFilter';
import type { StickerPackInfo } from '../types';

const pack = (id: string, animated: boolean) => ({ identifier: id, animated }) as StickerPackInfo;
const packs = [pack('a', true), pack('b', false), pack('c', true)];

describe('filterPacks', () => {
  it('keeps all, only animated or only still packs', () => {
    expect(filterPacks(packs, 'all')).toBe(packs);
    expect(filterPacks(packs, 'animated').map((p) => p.identifier)).toEqual(['a', 'c']);
    expect(filterPacks(packs, 'static').map((p) => p.identifier)).toEqual(['b']);
  });
});

describe('packLayoutFor', () => {
  it('follows the button, else grid on wide windows', () => {
    expect(packLayoutFor('auto', false)).toBe('list');
    expect(packLayoutFor('auto', true)).toBe('grid');
    expect(packLayoutFor('grid', false)).toBe('grid');
    expect(packLayoutFor('list', true)).toBe('list');
  });
});

describe('emptyFilterText', () => {
  it('names the kind', () => {
    expect(emptyFilterText('animated')).toContain('animierten');
    expect(emptyFilterText('static')).toContain('statischen');
  });
});
