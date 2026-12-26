import { describe, expect, it } from '@jest/globals';
import { isNewer, parseLatestRelease, parseVersion, shouldOffer } from '../app/updateLogic';

const release = {
  tag_name: 'v1.0.12',
  html_url: 'https://github.com/x/y/releases/tag/v1.0.12',
  assets: [
    { name: 'Instant-Sticker.aab', browser_download_url: 'https://x/aab' },
    { name: 'Instant-Sticker.apk', browser_download_url: 'https://x/apk' },
  ],
};
const installed = { name: '1.0.9', code: 320, fromStore: false };

describe('updateLogic', () => {
  it('reads versions from tags', () => {
    expect(parseVersion('v1.0.9')).toEqual([1, 0, 9]);
    expect(parseVersion('1.12.0')).toEqual([1, 12, 0]);
    expect(parseVersion('v1.0')).toBeNull();
    expect(parseVersion('nightly')).toBeNull();
  });

  it('compares versions number by number', () => {
    expect(isNewer('1.0.10', '1.0.9')).toBe(true);
    expect(isNewer('1.1.0', '1.0.99')).toBe(true);
    expect(isNewer('2.0.0', '1.9.9')).toBe(true);
    expect(isNewer('1.0.9', '1.0.9')).toBe(false);
    expect(isNewer('1.0.9', '1.1.0')).toBe(false);
    expect(isNewer('nightly', '1.0.0')).toBe(false);
  });

  it('picks the APK download', () => {
    expect(parseLatestRelease(release)).toEqual({ name: '1.0.12', url: 'https://x/apk' });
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
    expect(shouldOffer(installed, latest, '1.0.12')).toBe(false);
    expect(shouldOffer(installed, latest, '1.0.10')).toBe(true);
    expect(shouldOffer(installed, latest, 'junk')).toBe(true);
    expect(shouldOffer({ ...installed, name: '1.0.12' }, latest, null)).toBe(false);
  });

  it('never offers to dev builds or Play Store installs', () => {
    const latest = parseLatestRelease(release);
    expect(shouldOffer({ ...installed, code: 1 }, latest, null)).toBe(false);
    expect(shouldOffer({ ...installed, fromStore: true }, latest, null)).toBe(false);
    expect(shouldOffer(null, latest, null)).toBe(false);
  });
});
