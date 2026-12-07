import { describe, expect, it } from '@jest/globals';
import { toggledMethod } from '../components/EditorScreen/cutout/cutoutMath';

describe('toggledMethod', () => {
  it('switches Auto and Stift on their own', () => {
    expect(toggledMethod(null, 'auto')).toBe('auto');
    expect(toggledMethod(null, 'pen')).toBe('manual');
    expect(toggledMethod('auto', 'pen')).toBe('adjust');
    expect(toggledMethod('manual', 'auto')).toBe('adjust');
  });

  it('turns one off and keeps the other', () => {
    expect(toggledMethod('adjust', 'pen')).toBe('auto');
    expect(toggledMethod('adjust', 'auto')).toBe('manual');
  });

  it('turns cutting out off when the last one goes', () => {
    expect(toggledMethod('auto', 'auto')).toBeNull();
    expect(toggledMethod('manual', 'pen')).toBeNull();
  });
});
