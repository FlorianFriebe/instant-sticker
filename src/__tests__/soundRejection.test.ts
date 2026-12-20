/** WhatsApp's sound refusal is recognised and offers adding the pack without sounds. */
import { describe, expect, it, jest } from '@jest/globals';
import { isSoundRejection, soundRejectionDialog } from '../app/soundRejection';

describe('isSoundRejection', () => {
  it('matches WhatsApp validation errors about a sound', () => {
    expect(isSoundRejection({ code: 'WA_VALIDATION_ERR', message: 'sticker sound rejected' })).toBe(true);
    expect(isSoundRejection({ code: 'WA_VALIDATION_ERR', message: 'Sticker Sound file too large' })).toBe(true);
  });

  it('ignores other validation errors and other codes', () => {
    expect(isSoundRejection({ code: 'WA_VALIDATION_ERR', message: 'tray image too large' })).toBe(false);
    expect(isSoundRejection({ code: 'WHATSAPP_MISSING', message: 'sound' })).toBe(false);
    expect(isSoundRejection(new Error('sound'))).toBe(false);
    expect(isSoundRejection(null)).toBe(false);
    expect(isSoundRejection('sound')).toBe(false);
  });
});

describe('soundRejectionDialog', () => {
  it('offers "Ohne Ton hinzufügen" first and wires it to the retry', () => {
    const retry = jest.fn();
    const d = soundRejectionDialog(retry);
    expect(d.title).toBe('WhatsApp nimmt den Ton nicht an');
    expect(d.buttons?.map((b) => b.label)).toEqual(['Ohne Ton hinzufügen', 'Abbrechen']);
    d.buttons?.[0]?.onPress?.();
    expect(retry).toHaveBeenCalledTimes(1);
    expect(d.buttons?.[1]?.onPress).toBeUndefined();
  });
});
