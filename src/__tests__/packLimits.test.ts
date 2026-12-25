import { describe, expect, it } from '@jest/globals';
import { isPackFull, MAX_STICKERS_PER_PACK, nextPackName } from '../components/PreviewExportModal/packLimits';
import { formatSecondsDe, shortenRatio } from '../components/PreviewExportModal/tooLargeMath';
import type { StickerPackInfo } from '../types';

describe('packLimits', () => {
  it('numbers follow-up packs and skips taken names', () => {
    expect(nextPackName('Montag-Mood', [])).toBe('Montag-Mood 2');
    expect(nextPackName('Montag-Mood 2', [])).toBe('Montag-Mood 3');
    expect(nextPackName('Mood', ['Mood 2', ' Mood 3 '])).toBe('Mood 4');
    expect(nextPackName('Ein Name mit zweiunddreißig Zeic', [])).toBe('Ein Name mit zweiunddreißig Ze 2');
  });

  it('treats 30 stickers as full', () => {
    const pack = { realStickerCount: MAX_STICKERS_PER_PACK } as StickerPackInfo;
    expect(isPackFull(pack)).toBe(true);
    expect(isPackFull({ ...pack, realStickerCount: 29 })).toBe(false);
  });
});

describe('tooLargeMath', () => {
  it('suggests how much of the clip to keep', () => {
    expect(shortenRatio(0)).toBe(1);
    expect(shortenRatio(300)).toBe(1);
    expect(shortenRatio(900)).toBeCloseTo(0.5);
    expect(shortenRatio(100_000)).toBe(0.2);
  });

  it('formats seconds the German way', () => {
    expect(formatSecondsDe(2240)).toBe('2,2 s');
    expect(formatSecondsDe(-5)).toBe('0,0 s');
  });
});
