/** Pack card: fill bar and second line. */
import { describe, expect, it } from '@jest/globals';
import { packFill, packSubline } from '../components/PacksTab/format';

describe('packFill', () => {
  it('shares and labels the fill', () => {
    expect(packFill(27)).toEqual({ share: 0.9, label: '27/30' });
    expect(packFill(30).share).toBe(1);
    expect(packFill(0).share).toBe(0);
  });
  it('labels small packs too', () => {
    expect(packFill(1).label).toBe('1/30');
  });
});

describe('packSubline', () => {
  it('names kind and WhatsApp state', () => {
    expect(packSubline(true, 'In WhatsApp')).toBe('Animiert · In WhatsApp');
    expect(packSubline(false, 'Noch nicht in WhatsApp')).toBe('Statisch · Noch nicht in WhatsApp');
  });
});
