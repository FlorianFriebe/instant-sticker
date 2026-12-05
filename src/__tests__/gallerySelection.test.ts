import { describe, expect, it } from '@jest/globals';
import { MAX_GALLERY_SELECTION, toggleSelected } from '../components/CreateTab/gallerySelection';

describe('toggleSelected', () => {
  it('keeps tap order and removes on second tap', () => {
    expect(toggleSelected(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleSelected(['a', 'b'], 'a')).toEqual(['b']);
  });

  it('stops at the limit', () => {
    const full = Array.from({ length: MAX_GALLERY_SELECTION }, (_, i) => `i${i}`);
    expect(toggleSelected(full, 'x')).toBe(full);
  });
});
