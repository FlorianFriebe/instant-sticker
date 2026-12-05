import { describe, expect, it } from '@jest/globals';
import { DEFAULT_TEXT_STYLE } from '../components/EditorScreen/editorOptions';
import { parseMyStyle, serializeMyStyle, type MyStyle } from '../components/EditorScreen/myStyle';

const style: MyStyle = {
  cornerRadiusRatio: 0.2,
  borderWidthPx: 6,
  borderColor: '#FF6117',
  textStyle: { ...DEFAULT_TEXT_STYLE, font: 'hand', color: '#000000' },
};

describe('myStyle', () => {
  it('round-trips', () => {
    expect(parseMyStyle(serializeMyStyle(style))).toEqual(style);
  });
  it('rejects missing or broken data', () => {
    expect(parseMyStyle(null)).toBeNull();
    expect(parseMyStyle('{')).toBeNull();
    expect(parseMyStyle(JSON.stringify({ ...style, borderColor: 'red' }))).toBeNull();
  });
  it('clamps numbers and fills text defaults', () => {
    const p = parseMyStyle(JSON.stringify({ cornerRadiusRatio: 3, borderWidthPx: 99, borderColor: '#FFFFFF' }));
    expect(p?.cornerRadiusRatio).toBe(0.5);
    expect(p?.borderWidthPx).toBe(24);
    expect(p?.textStyle).toEqual(DEFAULT_TEXT_STYLE);
  });
});
