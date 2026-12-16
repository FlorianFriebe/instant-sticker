/** The emojis this phone cannot draw (its font shows a box), asked once per app start and kept. */
import { useEffect, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import { ALL_EMOJIS } from './emojiSearch';

const EMPTY: ReadonlySet<string> = new Set();
let asked: Promise<ReadonlySet<string>> | null = null;

/** One question to the font for the whole emoji list; an error means "hide nothing". */
function askOnce(): Promise<ReadonlySet<string>> {
  asked ??= WaStickerBridge.missingEmojis(ALL_EMOJIS.map((e) => e.emoji))
    .then((list): ReadonlySet<string> => new Set(list))
    .catch(() => EMPTY);
  return asked;
}

/** Empty until the answer is there (usually a few milliseconds), then the emojis to hide. */
export function useMissingEmojis(): ReadonlySet<string> {
  const [missing, setMissing] = useState<ReadonlySet<string>>(EMPTY);
  useEffect(() => {
    let alive = true;
    askOnce().then((set) => {
      if (alive && set.size > 0) setMissing(set);
    });
    return () => {
      alive = false;
    };
  }, []);
  return missing;
}
