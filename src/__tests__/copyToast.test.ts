import { describe, expect, it } from '@jest/globals';
import { copyToast } from '../components/PacksTab/useStickerActions';

describe('copyToast', () => {
  it('names copies', () => {
    expect(copyToast(1, 'Memes', false)).toBe('Kopie in „Memes“ gespeichert');
    expect(copyToast(3, 'Memes', false)).toBe('3 Kopien in „Memes“');
  });
  it('names moves', () => {
    expect(copyToast(1, 'Memes', true)).toBe('In „Memes“ verschoben');
    expect(copyToast(2, 'Memes', true)).toBe('2 Sticker in „Memes“ verschoben');
  });
});
