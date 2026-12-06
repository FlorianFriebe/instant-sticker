/**
 * Pure logic for the "Neue Version da" hint: reads GitHub's latest release and decides whether to offer it.
 * Releases are tagged v<major>.<minor>.<run>; the run number is also the app's versionCode (release-apk.yml).
 */
import type { AppVersion } from '../types';

export const LATEST_RELEASE_URL =
  'https://api.github.com/repos/FlorianFriebe/instant-sticker/releases/latest';
export const APK_ASSET_NAME = 'Instant-Sticker.apk';
/** Back in the app after this long: look again. */
export const RECHECK_MS = 6 * 60 * 60 * 1000;
/** Saved versionCode the person answered "Später" for. */
export const DISMISSED_KEY = 'update.dismissedCode';

export interface LatestRelease {
  name: string;
  code: number;
  /** Direct APK download, else the release page. */
  url: string;
}

interface GitHubAsset {
  name?: unknown;
  browser_download_url?: unknown;
}

/** versionCode from a tag like "v2.1.89"; null for anything else. */
export function codeFromTag(tag: string): number | null {
  const m = /^v?\d+\.\d+\.(\d+)$/.exec(tag.trim());
  return m ? Number(m[1]) : null;
}

/** The parts of GitHub's /releases/latest answer we need; null if it does not look like our release. */
export function parseLatestRelease(json: unknown): LatestRelease | null {
  if (!json || typeof json !== 'object') return null;
  const r = json as { tag_name?: unknown; html_url?: unknown; assets?: unknown; draft?: unknown; prerelease?: unknown };
  if (r.draft === true || r.prerelease === true || typeof r.tag_name !== 'string') return null;
  const code = codeFromTag(r.tag_name);
  if (code === null) return null;
  const assets = Array.isArray(r.assets) ? (r.assets as GitHubAsset[]) : [];
  const apk = assets.find((a) => a.name === APK_ASSET_NAME && typeof a.browser_download_url === 'string');
  const page = typeof r.html_url === 'string' ? r.html_url : null;
  const url = (apk?.browser_download_url as string | undefined) ?? page;
  if (!url) return null;
  return { name: r.tag_name.replace(/^v/, ''), code, url };
}

/** True when the hint should show for [latest]. Dev builds (code 1) and Play Store installs never get it. */
export function shouldOffer(
  installed: AppVersion | null,
  latest: LatestRelease | null,
  dismissedCode: number | null
): boolean {
  if (!installed || !latest || installed.fromStore || installed.code <= 1) return false;
  if (latest.code <= installed.code) return false;
  return dismissedCode === null || latest.code > dismissedCode;
}
