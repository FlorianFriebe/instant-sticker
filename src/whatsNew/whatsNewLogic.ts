/**
 * Pure logic for the "Neu in dieser Version" note: which bullets to show once after an update.
 */
import type { WhatsNewEntry } from './notes';

/** Saved highest entry id the person has already seen. */
export const SEEN_KEY = 'whatsNew.seenId';
/** The note stays compact even after skipping many versions. */
export const MAX_ITEMS = 6;

/** Highest id in [entries], 0 for none. */
export function latestId(entries: readonly WhatsNewEntry[]): number {
  return entries.reduce((max, e) => Math.max(max, e.id), 0);
}

/** Saved value as an id; null when missing or broken. */
export function parseSeenId(raw: string | null): number | null {
  if (raw === null) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

/**
 * Bullets to show, newest first, at most [MAX_ITEMS].
 * Without a saved id: a fresh install shows nothing (the intro explains the app);
 * someone who used the app before this note existed gets the newest entries.
 */
export function unseenItems(
  entries: readonly WhatsNewEntry[],
  seenId: number | null,
  isFreshInstall: boolean
): string[] {
  if (seenId === null && isFreshInstall) return [];
  const seen = seenId ?? 0;
  return [...entries]
    .filter((e) => e.id > seen)
    .sort((a, b) => b.id - a.id)
    .flatMap((e) => e.items)
    .slice(0, MAX_ITEMS);
}
