import { describe, expect, it } from '@jest/globals';
import { mainLabel, shareHint } from '../components/share/shareLogic';

describe('Telegram import', () => {
  it('says what Telegram does with the pack', () => {
    expect(shareHint({ kind: 'pack' }, 'telegram', 'sticker', 'telegram', 5)).toContain('eigenes Sticker-Pack');
    expect(mainLabel('telegram', 5, false, true)).toBe('In Telegram übernehmen');
    expect(mainLabel('telegram', 5, true)).toBe('An Telegram senden');
  });
});
