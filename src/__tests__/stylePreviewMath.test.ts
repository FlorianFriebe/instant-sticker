import { describe, expect, it } from '@jest/globals';
import { previewSize, previewValues } from '../components/MyStyle/stylePreviewMath';
import { DEFAULT_STYLE_PARTS, type MyStyle } from '../components/EditorScreen/myStyle/myStyle';
import { DEFAULT_TEXT_STYLE } from '../components/EditorScreen/editorOptions';
import { NEUTRAL_LOOK } from '../look/lookMath';

const style: MyStyle = {
  aspectLock: '4:5',
  cornerRadiusRatio: 0.1,
  borderWidthPx: 16,
  borderColor: '#FFFFFF',
  textStyle: { ...DEFAULT_TEXT_STYLE, color: '#FF0000' },
  look: NEUTRAL_LOOK,
  parts: { ...DEFAULT_STYLE_PARTS, format: true },
};

describe('style preview', () => {
  it('fits the format into the box', () => {
    expect(previewSize('1:1', 160)).toEqual({ width: 160, height: 160 });
    expect(previewSize('4:5', 160)).toEqual({ width: 128, height: 160 });
    expect(previewSize('16:9', 160)).toEqual({ width: 160, height: 90 });
    expect(previewSize('free', 160)).toEqual({ width: 160, height: 160 });
  });

  it('scales border and corner to the sample size', () => {
    const v = previewValues(style, 256);
    expect(v.height).toBe(256);
    expect(v.borderWidth).toBeCloseTo(8);
    expect(v.radius).toBeCloseTo(0.1 * v.width);
    expect(v.textColor).toBe('#FF0000');
  });

  it('keeps switched-off parts neutral', () => {
    const v = previewValues({ ...style, parts: { ...style.parts, format: false, border: false, textColor: false } }, 200);
    expect(v.width).toBe(200);
    expect(v.borderWidth).toBe(0);
    expect(v.textColor).toBe(DEFAULT_TEXT_STYLE.color);
  });
});
