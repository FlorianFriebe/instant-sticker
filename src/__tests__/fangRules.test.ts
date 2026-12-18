import { describe, expect, it } from '@jest/globals';
import {
  appChoices,
  mergeApps,
  DEFAULT_FANG_RULES,
  parseFangRules,
  parseSeenApps,
  toggleApp,
} from '../components/FangRules/fangRules';

describe('fang rules', () => {
  it('falls back to defaults on bad input', () => {
    expect(parseFangRules(null)).toEqual(DEFAULT_FANG_RULES);
    expect(parseFangRules('{')).toEqual(DEFAULT_FANG_RULES);
    expect(parseSeenApps('nope')).toEqual([]);
  });

  it('reads saved rules', () => {
    expect(parseFangRules('{"onlyApps":true,"apps":["TikTok",3],"express":true}')).toEqual({
      onlyApps: true,
      apps: ['TikTok'],
      express: true,
      takeSound: true,
    });
  });

  it('keeps sound on for old rules and persists an explicit opt-out', () => {
    expect(parseFangRules(null).takeSound).toBe(true);
    expect(parseFangRules(JSON.stringify({ ...DEFAULT_FANG_RULES, takeSound: false })).takeSound).toBe(false);
  });

  it('shows seen apps plus chosen ones not seen lately', () => {
    expect(appChoices(['TikTok', 'WhatsApp'], ['tiktok', 'Instagram'])).toEqual(['TikTok', 'WhatsApp', 'Instagram']);
  });

  it('toggles apps ignoring case', () => {
    expect(toggleApp(['TikTok'], 'tiktok')).toEqual([]);
    expect(toggleApp([], 'YouTube')).toEqual(['YouTube']);
  });
  it('merges gallery apps after seen ones without duplicates', () => {
    expect(mergeApps(['TikTok'], ['tiktok', 'Instagram', 'instagram'])).toEqual(['TikTok', 'Instagram']);
  });
});
