import { describe, expect, it } from '@jest/globals';
import { buildElements, chipLabel, isEmojiText, tabOf } from '../components/EditorScreen/text/elementList';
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
  it('keeps the drawing order and numbers texts and lines among themselves (#307)', () => {
    const line = (id: string, color: string): MemeTextItem => ({ ...item(id, ''), line: { color, width: 0.01, points: [0, 0] } });
    const els = buildElements([line('l', '#FF0000'), item('a', 'Hallo'), item('b', '😺'), line('m', '#00FF00'), item('c', 'na?', true)]);
    expect(els).toEqual([
      { kind: 'line', id: 'l', num: 1, color: '#FF0000' },
      { kind: 'text', id: 'a', label: 'Hallo', num: 1 },
      { kind: 'emoji', id: 'b', label: '😺' },
      { kind: 'line', id: 'm', num: 2, color: '#00FF00' },
      { kind: 'text', id: 'c', label: 'NA?', num: 2 },
    ]);
    expect(els.map(tabOf)).toEqual(['pen', 'text', 'sticker', 'pen', 'text']);
  });
  it('lists pictures as sticker elements', () => {
    const els = buildElements([{ ...item('p', ''), image: 'file:///a.webp' }, item('a', 'Hi')]);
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
