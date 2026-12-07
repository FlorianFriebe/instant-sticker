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

  it('drops the text when no text part is on, and the outline when it is off', () => {
    const textOff = { ...style.parts, font: false, textColor: false, textOutline: false, effect: false };
    expect(previewValues({ ...style, parts: textOff }, 200).showText).toBe(false);
    const outlineOff = previewValues({ ...style, parts: { ...style.parts, textOutline: false } }, 200);
    expect(outlineOff.showText).toBe(true);
    expect(outlineOff.outlineWidth).toBe(0);
  });

  it('shows the look only while it is on', () => {
    const look = { ...NEUTRAL_LOOK, filter: 'bw' as const };
    expect(previewValues({ ...style, look, parts: { ...style.parts, look: true } }, 200).look.filter).toBe('bw');
    expect(previewValues({ ...style, look }, 200).look).toEqual(NEUTRAL_LOOK);
  });
});
