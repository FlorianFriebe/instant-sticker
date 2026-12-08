import { describe, expect, it } from '@jest/globals';
import { buildElements, chipLabel, isEmojiText, strokeSelectionAfterRemove, tabOf } from '../components/EditorScreen/text/elementList';
import { DEFAULT_TEXT_STYLE } from '../components/EditorScreen/editorOptions';
import type { MemeTextItem } from '../types';

const item = (id: string, text: string, caps = false): MemeTextItem => ({
  id,
  text,
  style: { ...DEFAULT_TEXT_STYLE, caps },
  box: { x: 0.5, y: 0.5, w: 0.5, h: 0.2 },
});

describe('isEmojiText', () => {
  it('knows emoji stickers', () => {
    expect(isEmojiText('😺')).toBe(true);
    expect(isEmojiText('❤️')).toBe(true);
    expect(isEmojiText('👍🏽')).toBe(true);
    expect(isEmojiText('👨‍👩‍👧')).toBe(true);
    expect(isEmojiText('🇩🇪')).toBe(true);
  });
  it('keeps words, digits and mixed text as text', () => {
    expect(isEmojiText('Hallo')).toBe(false);
    expect(isEmojiText('Hallo 😺')).toBe(false);
    expect(isEmojiText('123')).toBe(false);
    expect(isEmojiText('#')).toBe(false);
    expect(isEmojiText('')).toBe(false);
  });
});

describe('buildElements', () => {
  it('numbers texts only, then emojis, then each line', () => {
    const els = buildElements([item('a', 'Hallo'), item('b', '😺'), item('c', 'na?', true)], [
      { color: '#FF0000', width: 0.01, points: [0, 0] },
      { color: '#00FF00', width: 0.01, points: [0, 0] },
    ]);
    expect(els).toEqual([
      { kind: 'text', id: 'a', label: 'Hallo', num: 1 },
      { kind: 'emoji', id: 'b', label: '😺' },
      { kind: 'text', id: 'c', label: 'NA?', num: 2 },
      { kind: 'line', index: 0, color: '#FF0000' },
      { kind: 'line', index: 1, color: '#00FF00' },
    ]);
    expect(els.map(tabOf)).toEqual(['text', 'sticker', 'text', 'pen', 'pen']);
  });
  it('lists pictures as sticker elements', () => {
    const els = buildElements([{ ...item('p', ''), image: 'file:///a.webp' }, item('a', 'Hi')], []);
    expect(els).toEqual([
      { kind: 'image', id: 'p', uri: 'file:///a.webp' },
      { kind: 'text', id: 'a', label: 'Hi', num: 1 },
    ]);
    expect(tabOf(els[0]!)).toBe('sticker');
  });
  it('shows an empty text as … and line breaks as spaces', () => {
    expect(chipLabel(item('a', ''))).toBe('…');
    expect(chipLabel(item('a', 'zwei\nZeilen'))).toBe('zwei Zeilen');
  });
});

describe('strokeSelectionAfterRemove', () => {
  it('moves the selection with the lines', () => {
    expect(strokeSelectionAfterRemove(null, 0)).toBeNull();
    expect(strokeSelectionAfterRemove(2, 2)).toBeNull();
    expect(strokeSelectionAfterRemove(3, 1)).toBe(2);
    expect(strokeSelectionAfterRemove(1, 3)).toBe(1);
  });
});
