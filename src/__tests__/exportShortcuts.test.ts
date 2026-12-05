import { describe, expect, it } from '@jest/globals';
import { importSteps, mainLabel, shortcutPreset, stepsSeenKey } from '../components/share/shareLogic';

describe('export shortcuts in the pack detail', () => {
  it('opens Telegram as the Telegram import', () => {
    const p = shortcutPreset('telegram');
    expect(p).toEqual({ dest: 'telegram', packMode: 'telegram', format: 'sticker' });
    expect(mainLabel(p.dest, 5, false, true)).toBe('In Telegram übernehmen');
  });

  it('saves single stickers to the gallery', () => {
    expect(shortcutPreset('gallery')).toEqual({ dest: 'gallery', packMode: 'stickers', format: 'sticker' });
  });

  it('sends GIFs to any other app', () => {
    expect(shortcutPreset('other')).toEqual({ dest: 'more', packMode: 'stickers', format: 'gif' });
  });

  it('has steps and a seen flag per shortcut', () => {
    for (const kind of ['telegram', 'gallery', 'other'] as const) {
      expect(importSteps(kind).length).toBeGreaterThan(1);
      expect(stepsSeenKey(kind)).toContain(kind);
    }
  });
});
