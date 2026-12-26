/**
 * Pure logic for the "Neue Version da" hint: reads GitHub's latest release and decides whether to offer it.
 * Releases are tagged v<major>.<minor>.<patch>, the same as the app's versionName (release-apk.yml).
 */
import type { AppVersion } from '../types';

export const LATEST_RELEASE_URL =
  'https://api.github.com/repos/FlorianFriebe/instant-sticker/releases/latest';
export const APK_ASSET_NAME = 'Instant-Sticker.apk';
/** Back in the app after this long: look again. */
export const RECHECK_MS = 6 * 60 * 60 * 1000;
/** Saved version name the person answered "Später" for. */
export const DISMISSED_KEY = 'update.dismissedVersion';

export interface LatestRelease {
  name: string;
  /** Direct APK download, else the release page. */
  url: string;
}

interface GitHubAsset {
  name?: unknown;
  browser_download_url?: unknown;
}

/** [major, minor, patch] of a version like "v1.0.3"; null for anything else. */
export function parseVersion(version: string): [number, number, number] | null {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(version.trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** True when [a] is a higher version than [b]; false when either one is unreadable. */
export function isNewer(a: string, b: string): boolean {
  const left = parseVersion(a);
  const right = parseVersion(b);
  if (!left || !right) return false;
  const i = left.findIndex((part, index) => part !== right[index]);
  return i >= 0 && (left[i] ?? 0) > (right[i] ?? 0);
}

/** The parts of GitHub's /releases/latest answer we need; null if it does not look like our release. */
export function parseLatestRelease(json: unknown): LatestRelease | null {
  if (!json || typeof json !== 'object') return null;
  const r = json as { tag_name?: unknown; html_url?: unknown; assets?: unknown; draft?: unknown; prerelease?: unknown };
  if (r.draft === true || r.prerelease === true || typeof r.tag_name !== 'string') return null;
  if (!parseVersion(r.tag_name)) return null;
  const assets = Array.isArray(r.assets) ? (r.assets as GitHubAsset[]) : [];
  const apk = assets.find((a) => a.name === APK_ASSET_NAME && typeof a.browser_download_url === 'string');
  const page = typeof r.html_url === 'string' ? r.html_url : null;
  const url = (apk?.browser_download_url as string | undefined) ?? page;
  if (!url) return null;
  return { name: r.tag_name.trim().replace(/^v/, ''), url };
}

/** True when the hint should show for [latest]. Dev builds (code 1) and Play Store installs never get it. */
export function shouldOffer(
  installed: AppVersion | null,
  latest: LatestRelease | null,
  dismissed: string | null
): boolean {
  if (!installed || !latest || installed.fromStore || installed.code <= 1) return false;
  if (!isNewer(latest.name, installed.name)) return false;
  return !dismissed || !parseVersion(dismissed) || isNewer(latest.name, dismissed);
}
