import { describe, expect, it } from '@jest/globals';
import {
  appearanceWord,
  editorSummary,
  lookSummary,
  magnetSummary,
  nextAppearance,
} from '../components/Settings/settingsSummary';

describe('settings summaries', () => {
  it('sums up the Sticker-Magnet', () => {
    expect(magnetSummary(true, { express: false, takeSound: true, onlyApps: true, apps: ['a', 'b', 'c'] })).toBe('An · Express aus · 3 Apps');
    expect(magnetSummary(false, { express: true, takeSound: true, onlyApps: false, apps: ['a'] })).toBe('Aus · Express an');
    expect(magnetSummary(true, { express: false, takeSound: true, onlyApps: true, apps: ['a'] })).toBe('An · Express aus · 1 App');
  });

  it('sums up the editor', () => {
    expect(editorSummary('tiktok', true)).toBe('Start TikTok-Rundung · Start/Ende an');
    expect(editorSummary('square', false)).toBe('Start eckig · Start/Ende aus');
  });

  it('sums up the look with its colour', () => {
    expect(lookSummary('dark', 'navy', true)).toBe('Dunkel · Nachtblau · Vibration an');
    expect(lookSummary('system', 'orange', false)).toBe('System · Orange · Vibration aus');
  });

  it('steps the appearance tile', () => {
    expect(nextAppearance('system')).toBe('light');
    expect(nextAppearance('light')).toBe('dark');
    expect(nextAppearance('dark')).toBe('system');
    expect(appearanceWord('dark')).toBe('Dunkel');
  });
});
