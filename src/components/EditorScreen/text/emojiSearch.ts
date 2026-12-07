/** Emoji search for "Sticker": all emojis with German names and words, groups and the search itself. */
import EMOJI_DATA from '../../../data/emojis.json';

/** One emoji with its German name and search words (CLDR via emojibase-data, MIT). */
export interface EmojiEntry {
  emoji: string;
  group: number;
  /** Name first, then tags. */
  words: string[];
}

/** Category chips of "Sticker"; `group` is the CLDR group number in emojis.json. */
export const EMOJI_GROUPS: { group: number; label: string }[] = [
  { group: 0, label: 'Gesichter' },
  { group: 1, label: 'Menschen' },
  { group: 3, label: 'Tiere' },
  { group: 4, label: 'Essen' },
  { group: 6, label: 'Aktivitäten' },
  { group: 5, label: 'Reisen' },
  { group: 7, label: 'Dinge' },
  { group: 8, label: 'Symbole' },
  { group: 9, label: 'Flaggen' },
];

export const ALL_EMOJIS: EmojiEntry[] = (EMOJI_DATA as [string, number, string][]).map(([emoji, group, words]) => ({
  emoji,
  group,
  words: words.split('|'),
}));

/** Lower case, umlauts and accents folded, so "kase" finds "Käse" and "Käse" finds "kaese". */
export function foldWord(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, 'a')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ae/g, 'a')
    .replace(/oe/g, 'o')
    .replace(/ue/g, 'u');
}

/** How well `entry` matches the folded query terms; 0 = not at all. */
function score(entry: EmojiEntry, terms: string[]): number {
  let total = 0;
  const words = entry.words.map(foldWord);
  for (const term of terms) {
    let best = 0;
    words.forEach((w, i) => {
      const name = i === 0;
      if (w === term) best = Math.max(best, name ? 6 : 5);
      else if (w.startsWith(term)) best = Math.max(best, name ? 4 : 3);
      else if (w.split(' ').some((part) => part.startsWith(term))) best = Math.max(best, 2);
      else if (w.includes(term)) best = Math.max(best, 1);
    });
    if (best === 0) return 0;
    total += best;
  }
  return total;
}

/** Emojis for a search ("katze", "lachen herz"): every word must match, best first, then CLDR order. */
export function searchEmojis(query: string, list: EmojiEntry[] = ALL_EMOJIS): EmojiEntry[] {
  const terms = foldWord(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  return list
    .map((e, i) => ({ e, i, s: score(e, terms) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.e);
}

export const emojisInGroup = (group: number, list: EmojiEntry[] = ALL_EMOJIS): EmojiEntry[] =>
  list.filter((e) => e.group === group);

export const RECENT_EMOJIS_KEY = 'recentEmojis';
export const MAX_RECENT_EMOJIS = 24;

/** Puts `emoji` first in the recent list, without duplicates. */
export function rememberEmoji(recent: string[], emoji: string): string[] {
  return [emoji, ...recent.filter((e) => e !== emoji)].slice(0, MAX_RECENT_EMOJIS);
}
