import { describe, expect, it } from '@jest/globals';

const { nextTag } = require('../../scripts/next-version') as {
  nextTag: (base: string, sha: string, lines: string[]) => string;
};

describe('nextTag', () => {
  it('starts a new line at .0', () => {
    expect(nextTag('1.0', 'new', [''])).toBe('v1.0.0');
    expect(nextTag('1.1', 'new', ['a\trefs/tags/v1.0.7'])).toBe('v1.1.0');
  });

  it('counts up from the highest patch, not the last one listed', () => {
    const tags = ['a\trefs/tags/v1.0.10', 'b\trefs/tags/v1.0.9', 'c\trefs/tags/v1.0.x'];
    expect(nextTag('1.0', 'new', tags)).toBe('v1.0.11');
  });

  it('keeps the tag of a commit that is already released', () => {
    expect(nextTag('1.0', 'b', ['a\trefs/tags/v1.0.1', 'b\trefs/tags/v1.0.0'])).toBe('v1.0.0');
  });
});
