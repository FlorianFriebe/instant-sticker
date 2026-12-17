import { describe, expect, it } from '@jest/globals';
import { DEFAULT_TEXT_STYLE } from '../components/EditorScreen/editorOptions';
import {
  DEFAULT_STYLE_PARTS,
  describePart,
  parseMyStyle,
  serializeMyStyle,
  styleTextPatch,
  type MyStyle,
} from '../components/EditorScreen/myStyle/myStyle';
import { lookOps, NEUTRAL_LOOK } from '../look/lookMath';

const style: MyStyle = {
  aspectLock: '1:1',
  cornerRadiusRatio: 0.2,
  borderWidthPx: 6,
  borderColor: '#FF6117',
  textStyle: { ...DEFAULT_TEXT_STYLE, font: 'hand', color: '#000000', anim: 'wiggle' },
  look: { ...NEUTRAL_LOOK, filter: 'bw' },
  parts: { ...DEFAULT_STYLE_PARTS, format: true },
};

describe('myStyle', () => {
  it('keeps individual corners in a saved style', () => {
    const next = { ...style, cornerRadii: [0.2, 0, 0.1, 0.3] as const };
    expect(parseMyStyle(serializeMyStyle(next))).toEqual(next);
  });
  it('round-trips border type and transparent gap', () => {
    const next = { ...style, borderKind: 'dash' as const, borderGapPx: 8, parts: { ...style.parts, borderKind: true, borderGap: true } };
    expect(parseMyStyle(serializeMyStyle(next))).toEqual(next);
  });
  it('round-trips', () => {
    expect(parseMyStyle(serializeMyStyle(style))).toEqual(style);
  });
  it('saves the look as native steps for Express-Magnet', () => {
    const saved = JSON.parse(serializeMyStyle(style)) as { lookOps: unknown };
    expect(saved.lookOps).toEqual(lookOps(style.look));
  });
  it('rejects missing or broken data', () => {
    expect(parseMyStyle(null)).toBeNull();
    expect(parseMyStyle('{')).toBeNull();
    expect(parseMyStyle(JSON.stringify({ ...style, borderColor: 'red' }))).toBeNull();
  });
  it('clamps numbers and fills defaults for styles saved before the overview', () => {
    const p = parseMyStyle(JSON.stringify({ cornerRadiusRatio: 3, borderWidthPx: 99, borderColor: '#FFFFFF' }));
    expect(p?.cornerRadiusRatio).toBe(0.5);
    expect(p?.borderWidthPx).toBe(24);
    expect(p?.textStyle).toEqual(DEFAULT_TEXT_STYLE);
    expect(p?.aspectLock).toBe('free');
    expect(p?.look).toEqual(NEUTRAL_LOOK);
    expect(p?.parts).toEqual(DEFAULT_STYLE_PARTS);
  });
});

describe('styleTextPatch', () => {
  const base = { ...DEFAULT_TEXT_STYLE, font: 'serif' as const, color: '#3D7BFF' };
  it('only takes the switched-on text parts', () => {
    const out = styleTextPatch(base, { ...style, parts: { ...DEFAULT_STYLE_PARTS, textColor: false } });
    expect(out.font).toBe('hand');
    expect(out.color).toBe('#3D7BFF');
    expect(out.anim).toBeUndefined();
  });
  it('adds the effect when it is on', () => {
    expect(styleTextPatch(base, { ...style, parts: { ...DEFAULT_STYLE_PARTS, effect: true } }).anim).toBe('wiggle');
  });
});

describe('describePart', () => {
  it('names the values', () => {
    expect(describePart('format', style)).toBe('1:1 fest');
    expect(describePart('corner', style)).toBe('20 %');
    expect(describePart('border', { ...style, borderWidthPx: 0 })).toBe('Aus');
    expect(describePart('effect', style)).toBe('Wackeln');
  });
});
