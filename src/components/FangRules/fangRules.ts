/** Sticker-Magnet rules, read by CaptureRules.kt from app value `fangRules`. */
export interface FangRules {
  /** Catch only screenshots of `apps` (app taken from the file name). */
  onlyApps: boolean;
  apps: string[];
  /** "Express-Magnet": save screenshots and screen recordings straight into the pack "Sticker-Magnet". */
  express: boolean;
  /** Keep the original sound for screen recordings caught by the Magnet. */
  takeSound: boolean;
}

export const FANG_RULES_KEY = 'fangRules';
/** Apps seen in screenshot names, newest first; written by the Sticker-Magnet service. */
export const FANG_SEEN_KEY = 'fangSeenApps';

export const DEFAULT_FANG_RULES: FangRules = { onlyApps: false, apps: [], express: false, takeSound: true };

export function parseFangRules(raw: string | null): FangRules {
  if (!raw) return DEFAULT_FANG_RULES;
  try {
    const o = JSON.parse(raw) as Partial<FangRules>;
    return {
      onlyApps: o.onlyApps === true,
      apps: Array.isArray(o.apps) ? o.apps.filter((a): a is string => typeof a === 'string') : [],
      express: o.express === true,
      takeSound: o.takeSound !== false,
    };
  } catch {
    return DEFAULT_FANG_RULES;
  }
}

export function parseSeenApps(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw) as unknown;
    return Array.isArray(v) ? v.filter((a): a is string => typeof a === 'string') : [];
  } catch {
    return [];
  }
}

/** [first] then the apps of [more] not in it yet (case ignored). */
export function mergeApps(first: string[], more: string[]): string[] {
  const lower = new Set(first.map((a) => a.toLowerCase()));
  const out = [...first];
  for (const a of more) {
    if (!lower.has(a.toLowerCase())) {
      lower.add(a.toLowerCase());
      out.push(a);
    }
  }
  return out;
}

/** Chips to show: seen apps plus chosen ones that were not seen lately. */
export function appChoices(seen: string[], chosen: string[]): string[] {
  const lower = new Set(seen.map((a) => a.toLowerCase()));
  return [...seen, ...chosen.filter((a) => !lower.has(a.toLowerCase()))];
}

export function toggleApp(apps: string[], app: string): string[] {
  return apps.some((a) => a.toLowerCase() === app.toLowerCase())
    ? apps.filter((a) => a.toLowerCase() !== app.toLowerCase())
    : [...apps, app];
}
