/**
 * Words (German, common English and chat slang) for the emojis WhatsApp uses as
 * sticker tags. Used to suggest tags from a sticker's text and to search stickers.
 * All words lower case, without umlauts folded (see `normalizeWord`).
 */
export const EMOJI_KEYWORDS: Record<string, string[]> = {
  '😂': ['lol', 'haha', 'hahaha', 'lach', 'lachen', 'witzig', 'lustig', 'xd', 'lmao', 'funny', 'joke', 'witz'],
  '🤣': ['rofl', 'kaputtlachen', 'brüller', 'trän', 'lmfao'],
  '💀': ['tot', 'dead', 'sterbe', 'ich sterbe', 'rip', 'skull', 'cringe'],
  '😭': ['heul', 'wein', 'traurig', 'sad', 'cry', 'schluchz'],
  '😍': ['verliebt', 'schön', 'wunderschön', 'hübsch', 'süß', 'cute', 'omg', 'wow'],
  '🥰': ['lieb', 'kuschel', 'awww', 'aww', 'herzig'],
  '❤️': ['liebe', 'love', 'herz', 'heart', 'ilu', 'hdl', 'hdgdl', 'lieb dich'],
  '😘': ['kuss', 'küss', 'bussi', 'kiss', 'schmatz'],
  '😡': ['wut', 'sauer', 'wütend', 'angry', 'mad', 'grr', 'boah', 'nervt'],
  '😱': ['schock', 'krass', 'what', 'wtf', 'omg', 'oh nein', 'hilfe'],
  '🤯': ['mind blown', 'unfassbar', 'irre', 'wahnsinn', 'krass'],
  '🤔': ['hmm', 'hm', 'überleg', 'denk', 'frage', 'warum', 'wieso', 'sus', 'think'],
  '😎': ['cool', 'chillig', 'chill', 'easy', 'boss', 'läuft'],
  '😴': ['müde', 'schlaf', 'gute nacht', 'gn8', 'nacht', 'tired', 'sleep', 'gähn', 'langweilig'],
  '😅': ['oops', 'ups', 'peinlich', 'sorry', 'hehe', 'awkward'],
  '🙈': ['peinlich', 'scham', 'hihi', 'nicht hinsehen', 'shy'],
  '🙏': ['bitte', 'danke', 'please', 'thanks', 'hoffentlich', 'beten'],
  '👍': ['ok', 'okay', 'oki', 'jo', 'ja', 'top', 'gut', 'passt', 'yes', 'klar', 'alles klar', 'daumen'],
  '👋': ['hallo', 'hi', 'hey', 'moin', 'servus', 'tschüss', 'bye', 'ciao', 'winke'],
  '👏': ['bravo', 'applaus', 'klatsch', 'glückwunsch', 'stark', 'respekt'],
  '🔥': ['fire', 'feuer', 'heiß', 'hot', 'geil', 'krass', 'lit', 'mega', 'hammer'],
  '🎉': ['party', 'feier', 'geburtstag', 'happy birthday', 'glückwunsch', 'yay', 'juhu', 'endlich'],
  '🥳': ['party', 'feiern', 'geburtstag', 'yay', 'woohoo'],
  '✨': ['magie', 'glitzer', 'schön', 'sparkle', 'special'],
  '👀': ['guck', 'schau', 'sehen', 'neugierig', 'eyes', 'hmm', 'spannend', 'drama'],
};

/** Lower case, trimmed, without punctuation; umlauts stay. */
export function normalizeWord(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Up to `max` emoji tags that fit the text, best first: a whole keyword in the
 * text, or a word of the text starting with a keyword of 4+ letters (e.g. "lachen").
 * Emojis typed into the text count first.
 */
export function suggestEmojis(text: string, max = 3): string[] {
  const found: string[] = [];
  const add = (emoji: string) => {
    if (!found.includes(emoji)) found.push(emoji);
  };
  for (const emoji of Object.keys(EMOJI_KEYWORDS)) {
    if (text.includes(emoji)) add(emoji);
  }
  const clean = ` ${normalizeWord(text)} `;
  const words = clean.trim().split(' ');
  for (const [emoji, keys] of Object.entries(EMOJI_KEYWORDS)) {
    const hit = keys.some(
      (k) => clean.includes(` ${k} `) || (k.length >= 4 && words.some((w) => w.startsWith(k)))
    );
    if (hit) add(emoji);
  }
  return found.slice(0, max);
}

/** Emojis whose words start with the search `query` (or that are the query itself). */
export function emojisForQuery(query: string): string[] {
  const q = normalizeWord(query);
  const raw = query.trim();
  if (!q && !raw) return [];
  return Object.entries(EMOJI_KEYWORDS)
    .filter(([emoji, keys]) => raw.includes(emoji) || (q.length >= 2 && keys.some((k) => k.startsWith(q))))
    .map(([emoji]) => emoji);
}
