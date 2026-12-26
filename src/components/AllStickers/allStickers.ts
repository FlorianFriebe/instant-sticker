/** "Alle Sticker": every sticker of every pack in one list, with search, favourites, recent and kind filters. */
import type { StickerItemInfo, StickerPackInfo } from '../../types';
import { searchStickers } from '../PacksTab/stickerSearch';

export interface StickerEntry {
  pack: StickerPackInfo;
  sticker: StickerItemInfo;
  /** "packId/fileName": stable across reloads, used for favourites and recent. */
  key: string;
}

export type StickerFilter = 'all' | 'favorites' | 'recent' | 'animated' | 'static' | 'duplicates';

export interface DuplicateStickerGroup {
  key: string;
  members: StickerEntry[];
}

export const STICKER_FILTERS: { id: StickerFilter; label: string }[] = [
  { id: 'all', label: 'Alle' },
  { id: 'favorites', label: 'Favoriten' },
  { id: 'recent', label: 'Zuletzt' },
  { id: 'animated', label: 'Animiert' },
  { id: 'static', label: 'Statisch' },
  { id: 'duplicates', label: 'Doppelte' },
];

/** How many stickers "Zuletzt" keeps. */
export const RECENT_MAX = 40;

export const stickerKey = (packId: string, fileName: string) => `${packId}/${fileName}`;

/** All real stickers (no placeholders), newest first. */
export function allStickers(packs: StickerPackInfo[]): StickerEntry[] {
  const out: StickerEntry[] = [];
  for (const pack of packs) {
    for (const sticker of pack.stickers) {
      if (!sticker.isPlaceholder) out.push({ pack, sticker, key: stickerKey(pack.identifier, sticker.fileName) });
    }
  }
  return out.sort((a, b) => b.sticker.createdAt - a.sticker.createdAt);
}

/** Resolves the latest pack entries and keeps the oldest sticker first. */
export function resolveDuplicateGroups(keys: string[][], entries: StickerEntry[]): DuplicateStickerGroup[] {
  const byKey = new Map(entries.map((entry) => [entry.key, entry]));
  return keys.flatMap((group) => {
    const members = group.flatMap((key) => byKey.get(key) ?? [])
      .sort((a, b) => a.sticker.createdAt - b.sticker.createdAt || a.key.localeCompare(b.key));
    return members.length > 1 ? [{ key: members[0]!.key, members }] : [];
  }).sort((a, b) => b.members.length - a.members.length);
}

/** The stickers to show for a search text and a filter; "Zuletzt" keeps the order they were used in. */
export function visibleStickers(
  packs: StickerPackInfo[],
  query: string,
  filter: StickerFilter,
  favorites: string[],
  recent: string[]
): StickerEntry[] {
  const base = query.trim()
    ? searchStickers(packs, query).map((h) => ({ ...h, key: stickerKey(h.pack.identifier, h.sticker.fileName) }))
    : allStickers(packs);
  switch (filter) {
    case 'favorites': {
      const fav = new Set(favorites);
      return base.filter((e) => fav.has(e.key));
    }
    case 'recent': {
      const byKey = new Map(base.map((e) => [e.key, e]));
      return recent.map((k) => byKey.get(k)).filter((e): e is StickerEntry => e !== undefined);
    }
    case 'animated':
      return base.filter((e) => e.pack.animated);
    case 'static':
      return base.filter((e) => !e.pack.animated);
    default:
      return base;
  }
}

/** Adds the keys that are not favourites yet, or removes them all when every one already is. */
export function toggleFavorites(favorites: string[], keys: string[]): string[] {
  const all = keys.every((k) => favorites.includes(k));
  if (all) return favorites.filter((f) => !keys.includes(f));
  return [...favorites, ...keys.filter((k) => !favorites.includes(k))];
}

/** Puts `key` in front of the recent list, without doubles, at most RECENT_MAX long. */
export function pushRecent(recent: string[], key: string): string[] {
  return [key, ...recent.filter((k) => k !== key)].slice(0, RECENT_MAX);
}

/** Packs a selection can be copied into: same kind (WhatsApp keeps GIFs and pictures apart); null when mixed. */
export function copyTargets(entries: StickerEntry[], packs: StickerPackInfo[]): StickerPackInfo[] | null {
  if (entries.length === 0) return [];
  const animated = entries[0]!.pack.animated;
  if (entries.some((e) => e.pack.animated !== animated)) return null;
  return packs.filter((p) => p.animated === animated);
}

/** Reads a saved key list; anything broken counts as empty. */
export function parseKeys(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((k): k is string => typeof k === 'string') : [];
  } catch {
    return [];
  }
}
