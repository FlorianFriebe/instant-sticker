import { describe, expect, it } from '@jest/globals';
import { iconFor, searchApps, suggestedApps } from '../components/FangRules/appPickerMath';
import type { InstalledApp } from '../types';

const app = (label: string, iconUri: string | null = null): InstalledApp => ({ label, packageName: label, iconUri });

describe('appPickerMath', () => {
  it('suggests chosen apps first, then the most screenshotted, at most six', () => {
    const seen = ['WhatsApp', 'Instagram', 'Chrome', 'YouTube', 'TikTok', 'Maps', 'Telegram'];
    expect(suggestedApps(seen, ['Reddit'])).toEqual(['Reddit', 'WhatsApp', 'Instagram', 'Chrome', 'YouTube', 'TikTok']);
    expect(suggestedApps(seen, ['whatsapp'])).toHaveLength(6);
    expect(suggestedApps([], [])).toEqual([]);
  });

  it('finds installed apps, names starting with the query first, at most eight', () => {
    const apps = ['Google', 'Gmail', 'Maps', 'Messages', 'Instagram', 'Telegram'].map((l) => app(l));
    expect(searchApps(apps, 'g').map((a) => a.label)).toEqual(['Google', 'Gmail', 'Messages', 'Instagram', 'Telegram']);
    expect(searchApps(apps, 'GRAM').map((a) => a.label)).toEqual(['Instagram', 'Telegram']);
    expect(searchApps(apps, '')).toHaveLength(6);
  });

  it('finds the icon by app name', () => {
    expect(iconFor([app('WhatsApp', 'file:///wa.png')], 'whatsapp')).toBe('file:///wa.png');
    expect(iconFor([], 'WhatsApp')).toBeNull();
  });
});
