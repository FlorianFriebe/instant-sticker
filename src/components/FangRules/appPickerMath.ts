/** "Nur bestimmte Apps": suggestions and the search in installed apps. Pure, no React. */
import type { InstalledApp } from '../../types';

/** How many suggestions show as chips. */
export const SUGGESTIONS = 6;
/** How many hits the search sheet shows (it never scrolls: type more to narrow down). */
export const SEARCH_HITS = 8;

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * Chips: the chosen apps first (they stay visible), then the apps with the most screenshots
 * lately ([seen] comes sorted), up to [max] in all, at least every chosen app.
 */
export function suggestedApps(seen: string[], chosen: string[], max = SUGGESTIONS): string[] {
  const out = [...chosen];
  for (const app of seen) {
    if (out.length >= max) break;
    if (!out.some((a) => same(a, app))) out.push(app);
  }
  return out;
}

/** Installed apps whose name contains [query] (case ignored), names starting with it first. */
export function searchApps(apps: InstalledApp[], query: string, max = SEARCH_HITS): InstalledApp[] {
  const q = query.trim().toLowerCase();
  if (!q) return apps.slice(0, max);
  const hits = apps.filter((a) => a.label.toLowerCase().includes(q));
  const starts = hits.filter((a) => a.label.toLowerCase().startsWith(q));
  const rest = hits.filter((a) => !a.label.toLowerCase().startsWith(q));
  return [...starts, ...rest].slice(0, max);
}

/** Icon of the installed app with this name, if there is one. */
export function iconFor(apps: InstalledApp[], name: string): string | null {
  return apps.find((a) => same(a.label, name))?.iconUri ?? null;
}
