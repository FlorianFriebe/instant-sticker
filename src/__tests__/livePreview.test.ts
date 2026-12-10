import { describe, expect, it } from '@jest/globals';
import { livePreview, restoreStyle } from '../components/EditorScreen/myStyle/livePreview';
import { DEFAULT_STYLE_PARTS, type MyStyle } from '../components/EditorScreen/myStyle/myStyle';
import { DEFAULT_MY_STYLE } from '../components/EditorScreen/myStyle/myStyle';

describe('Mein Stil live on the sticker', () => {
  const draft: MyStyle = { ...DEFAULT_MY_STYLE, parts: { ...DEFAULT_STYLE_PARTS, format: true, look: true, font: true } };

  it('shows only parts that can be undone exactly', () => {
    const p = livePreview(draft).parts;
    expect(p.format).toBe(false);
    expect(p.font).toBe(false);
    expect(p.look).toBe(true);
    expect(p.corner).toBe(true);
  });

  it('restores rounding, border and look, nothing else', () => {
    const { parts, ...values } = DEFAULT_MY_STYLE;
    void parts;
    const back = restoreStyle(values);
    expect(back.parts.corner && back.parts.border && back.parts.borderColor && back.parts.look).toBe(true);
    expect(back.parts.format || back.parts.font || back.parts.effect).toBe(false);
  });
});
