import { describe, expect, it } from '@jest/globals';
import { mediaLabel, spokenDuration } from '../components/CreateTab/mediaLabel';

describe('mediaLabel', () => {
  it('speaks durations in German', () => {
    expect(spokenDuration(0)).toBe('0 Sekunden');
    expect(spokenDuration(1000)).toBe('1 Sekunde');
    expect(spokenDuration(5400)).toBe('5 Sekunden');
    expect(spokenDuration(60_000)).toBe('1 Minute');
    expect(spokenDuration(123_000)).toBe('2 Minuten 3 Sekunden');
    expect(spokenDuration(undefined)).toBe('0 Sekunden');
  });

  it('names the media kind', () => {
    expect(mediaLabel({ kind: 'static', durationMs: 0 })).toBe('Bild');
    expect(mediaLabel({ kind: 'gif', durationMs: 2000 })).toBe('GIF');
    expect(mediaLabel({ kind: 'video', durationMs: 5000, isFavorite: true })).toBe('Video, 5 Sekunden, Favorit');
  });
});
