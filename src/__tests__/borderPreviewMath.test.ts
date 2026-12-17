/** Verifies that the two scribble strokes vary between each other but remain stable across frames. */
import { describe, expect, it } from '@jest/globals';
import { roughOutlinePath } from '../components/CropCanvas/borderPreviewMath';

describe('scribbled outline', () => {
  it('creates stable distinct closed paths including rounded corners', () => {
    const box = { left: 10, top: 10, width: 100, height: 70 };
    const first = roughOutlinePath(box, 12, 4, 1);
    expect(first).toBe(roughOutlinePath(box, 12, 4, 1));
    expect(first).not.toBe(roughOutlinePath(box, 12, 4, 2));
    expect(first.startsWith('M')).toBe(true);
    expect(first.endsWith(' Z')).toBe(true);
    expect(first).not.toContain('NaN');
  });
});
