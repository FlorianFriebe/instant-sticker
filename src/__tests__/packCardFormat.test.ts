/** Pack card: fill bar and second line. */
import { describe, expect, it } from '@jest/globals';
import { packFill, packSubline } from '../components/PacksTab/format';

describe('packFill', () => {
  it('shares and labels the fill', () => {
    expect(packFill(27)).toEqual({ share: 0.9, label: '27/30', inside: true });
    expect(packFill(30).share).toBe(1);
    expect(packFill(0).share).toBe(0);
  });
  it('puts small numbers beside the orange part', () => {
    expect(packFill(6).inside).toBe(false);
    expect(packFill(9).inside).toBe(true);
  });
});

describe('packSubline', () => {
  it('names kind and WhatsApp state', () => {
    expect(packSubline(true, true)).toBe('Animiert · In WhatsApp');
    expect(packSubline(false, false)).toBe('Statisch · Noch nicht in WhatsApp');
  });
});
