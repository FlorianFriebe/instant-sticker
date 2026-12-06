import { describe, expect, it } from '@jest/globals';
import { codeFromTag, parseLatestRelease, shouldOffer } from '../app/updateLogic';

const release = {
  tag_name: 'v2.1.95',
  html_url: 'https://github.com/x/y/releases/tag/v2.1.95',
  assets: [
    { name: 'Instant-Sticker.aab', browser_download_url: 'https://x/aab' },
    { name: 'Instant-Sticker.apk', browser_download_url: 'https://x/apk' },
  ],
};
const installed = { name: '2.1.89', code: 89, fromStore: false };

describe('updateLogic', () => {
  it('reads the run number from the tag', () => {
    expect(codeFromTag('v2.1.89')).toBe(89);
    expect(codeFromTag('2.1.90')).toBe(90);
    expect(codeFromTag('v2.1')).toBeNull();
    expect(codeFromTag('nightly')).toBeNull();
  });

  it('picks the APK download', () => {
    expect(parseLatestRelease(release)).toEqual({ name: '2.1.95', code: 95, url: 'https://x/apk' });
  });

  it('falls back to the release page without an APK', () => {
    expect(parseLatestRelease({ ...release, assets: [] })?.url).toBe(release.html_url);
  });

  it('ignores drafts, pre-releases and junk', () => {
    expect(parseLatestRelease({ ...release, prerelease: true })).toBeNull();
    expect(parseLatestRelease({ message: 'Not Found' })).toBeNull();
    expect(parseLatestRelease(null)).toBeNull();
  });

  it('offers only newer versions not dismissed', () => {
    const latest = parseLatestRelease(release);
    expect(shouldOffer(installed, latest, null)).toBe(true);
    expect(shouldOffer(installed, latest, 95)).toBe(false);
    expect(shouldOffer(installed, latest, 92)).toBe(true);
    expect(shouldOffer({ ...installed, code: 95 }, latest, null)).toBe(false);
  });

  it('never offers to dev builds or Play Store installs', () => {
    const latest = parseLatestRelease(release);
    expect(shouldOffer({ ...installed, code: 1 }, latest, null)).toBe(false);
    expect(shouldOffer({ ...installed, fromStore: true }, latest, null)).toBe(false);
    expect(shouldOffer(null, latest, null)).toBe(false);
  });
});
