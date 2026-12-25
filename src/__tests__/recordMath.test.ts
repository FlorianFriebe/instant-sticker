import { describe, expect, it } from '@jest/globals';
import { recordZone, recordRoom, recordTrack } from '../components/EditorScreen/sound/recordMath';

describe('recordZone', () => {
  it('keeps holding for small moves', () => {
    expect(recordZone(-40, -20)).toBe('hold');
    expect(recordZone(40, 10)).toBe('hold');
  });
  it('is over the trash at the left and over the lock at the right', () => {
    expect(recordZone(-80, -10)).toBe('cancel');
    expect(recordZone(80, 10)).toBe('lock');
    // Sideways wins over a little up.
    expect(recordZone(-90, -85)).toBe('cancel');
  });
  it('takes a slide up for the lock too, like in chats', () => {
    expect(recordZone(-10, -80)).toBe('lock');
    expect(recordZone(-70, -65)).toBe('hold');
  });
});

describe('recordTrack', () => {
  const samples = (until: number) => Array.from({ length: until / 100 }, (_, i) => ({ ms: i * 100, level: 0.5 }));

  it('fills in the time the sticker lasts', () => {
    const half = recordTrack(samples(3000), 3000, 6000, 40);
    expect(half.bars).toHaveLength(40);
    expect(half.bars.filter((b) => b !== null)).toHaveLength(20);
    expect(half.inSticker).toBe(40);
    expect(recordRoom(3000, 6000)).toBe('von 6,0 s');
  });

  it('is full exactly at the end of the sticker', () => {
    const full = recordTrack(samples(6000), 6000, 6000, 40);
    expect(full.bars.every((b) => b === 0.5)).toBe(true);
    expect(full.inSticker).toBe(40);
  });

  it('keeps its width when the recording is longer and marks the end of the sticker', () => {
    const long = recordTrack(samples(8000), 8000, 6000, 40);
    expect(long.bars).toHaveLength(40);
    expect(long.bars.every((b) => b !== null)).toBe(true);
    expect(long.inSticker).toBe(30);
    expect(recordRoom(7400, 6000)).toBe('1,4 s länger');
  });

  it('is empty before the first level', () => {
    expect(recordTrack([], 0, 6000, 40).bars.every((b) => b === null)).toBe(true);
  });
});
