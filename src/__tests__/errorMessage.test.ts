import { describe, expect, it } from '@jest/globals';
import { errorMessage } from '../errorMessage';

describe('errorMessage', () => {
  it('reads messages from errors and error-like objects', () => {
    expect(errorMessage(new Error('kaputt'))).toBe('kaputt');
    expect(errorMessage({ message: 'nativ' })).toBe('nativ');
    expect(errorMessage('text')).toBe('text');
    expect(errorMessage({ message: 3 })).toBe('[object Object]');
  });
});
