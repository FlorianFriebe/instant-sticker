import { describe, expect, it } from '@jest/globals';
import { DEFAULT_TEXT_STYLE, TEXT_SHAPES } from '../components/EditorScreen/editorOptions';
import { nativeMemeText } from '../native/bridge/nativeStyle';

const box = { x: 0.5, y: 0.5, w: 0.5, h: 0.2 };

describe('text shapes', () => {
  it('sends no shape for plain texts', () => {
    const n = nativeMemeText({ id: 'a', text: 'hi', style: DEFAULT_TEXT_STYLE, box });
    expect(n.textShape).toBe('none');
  });

  it('sends shape and its colour', () => {
    const style = { ...DEFAULT_TEXT_STYLE, shape: 'bubble' as const, shapeColor: '#FFD21F' };
    const n = nativeMemeText({ id: 'a', text: 'hi', style, box });
    expect(n.textShape).toBe('bubble');
    expect(n.textShapeColor).toBe('#FFD21F');
  });

  it('gives bubble and banner a readable look without text outline', () => {
    for (const s of TEXT_SHAPES.filter((t) => t.value !== 'none')) {
      expect(s.look.outlinePx).toBe(0);
      expect(s.look.shapeColor).not.toBe(s.look.color);
    }
  });
});
