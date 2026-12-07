/** "Einstellungen": creator name and byte sizes. */
import { describe, expect, it } from '@jest/globals';
import { formatBytes, normalizePublisher, PUBLISHER_MAX_LENGTH } from '../components/Settings/settingsLogic';

describe('normalizePublisher', () => {
  it('trims and folds spaces', () => {
    expect(normalizePublisher('  Flori   Sticker ')).toBe('Flori Sticker');
  });

  it('empty means no own name', () => {
    expect(normalizePublisher('   ')).toBeNull();
    expect(normalizePublisher(null)).toBeNull();
    expect(normalizePublisher(undefined)).toBeNull();
  });

  it('cuts long names', () => {
    expect(normalizePublisher('x'.repeat(100))).toHaveLength(PUBLISHER_MAX_LENGTH);
  });
});

describe('formatBytes', () => {
  it('formats each unit', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(-5)).toBe('0 B');
    expect(formatBytes(Number.NaN)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(840 * 1024)).toBe('840 KB');
    expect(formatBytes(12.34 * 1024 * 1024)).toBe('12,3 MB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5 MB');
    expect(formatBytes(250 * 1024 * 1024)).toBe('250 MB');
    expect(formatBytes(1.2 * 1024 ** 3)).toBe('1,2 GB');
  });
});
