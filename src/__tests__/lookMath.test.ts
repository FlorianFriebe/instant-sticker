import { describe, expect, it } from '@jest/globals';
import { isNeutralLook, lookOps, NEUTRAL_LOOK, previewFilter, scaleOp } from '../look/lookMath';
import { DEFAULT_TEXT_STYLE, hasMovingText } from '../components/EditorScreen/editorOptions';
import { mirrorStroke, strokeFromScreen, turnStrokeClockwise } from '../components/EditorScreen/look/paintMath';

it('sends warmth and vignette to the Android renderer in order', () => {
  const look = { ...NEUTRAL_LOOK, warmth: -25, vignette: 75 };
  expect(isNeutralLook(look)).toBe(false);
  expect(lookOps(look)).toEqual([{ op: 'warmth', amount: -0.5 }, { op: 'vignette', amount: 0.75 }]);
  expect(previewFilter(look)).toEqual([]);
});

describe('lookOps', () => {
  it('is empty for the neutral look', () => {
    expect(lookOps(NEUTRAL_LOOK)).toEqual([]);
    expect(isNeutralLook(NEUTRAL_LOOK)).toBe(true);
  });

  it('puts the preset first, then the sliders as factors', () => {
    const ops = lookOps({ filter: 'bw', brightness: 20, contrast: 0, saturation: -50 });
    expect(ops[0]).toEqual({ op: 'grayscale', amount: 1 });
    expect(ops.slice(-2)).toEqual([
      { op: 'brightness', amount: 1.2 },
      { op: 'saturate', amount: 0.5 },
    ]);
  });

  it('scales the preset by its strength', () => {
    expect(lookOps({ ...NEUTRAL_LOOK, filter: 'bw', strength: 50 })).toEqual([
      { op: 'grayscale', amount: 0.5 },
      { op: 'contrast', amount: 1.05 },
    ]);
    expect(lookOps({ ...NEUTRAL_LOOK, filter: 'vivid', strength: 100 })).toEqual(lookOps({ ...NEUTRAL_LOOK, filter: 'vivid' }));
    expect(isNeutralLook({ ...NEUTRAL_LOOK, filter: 'sepia', strength: 0 })).toBe(true);
    expect(scaleOp({ op: 'saturate', amount: 0.7 }, 0)).toEqual({ op: 'saturate', amount: 1 });
  });

  it('gives React Native the same steps', () => {
    expect(previewFilter({ ...NEUTRAL_LOOK, contrast: 10 })).toEqual([{ contrast: 1.1 }]);
  });
});

describe('paint strokes', () => {
  const s = { color: '#FF0000', width: 0.02, points: [0.1, 0.2, 0.3, 0.4] };

  it('turns points clockwise like the photo', () => {
    expect(turnStrokeClockwise(s).points).toEqual([0.8, 0.1, 0.6, 0.3]);
  });

  it('mirrors x', () => {
    expect(mirrorStroke(s).points).toEqual([0.9, 0.2, 0.7, 0.4]);
  });

  it('normalizes screen points to the image box', () => {
    const st = strokeFromScreen([60, 70, 160, 120], { left: 10, top: 20, width: 200, height: 100 }, 10, '#000000');
    expect(st.points).toEqual([0.25, 0.5, 0.75, 1]);
    expect(st.width).toBeCloseTo(0.05);
  });
});

describe('hasMovingText', () => {
  const base = { id: 't', box: { x: 0.5, y: 0.5, w: 0.5, h: 0.2 }, style: DEFAULT_TEXT_STYLE };
  it('needs a visible text with an effect', () => {
    expect(hasMovingText([{ ...base, text: 'Hi' }])).toBe(false);
    expect(hasMovingText([{ ...base, text: ' ', style: { ...DEFAULT_TEXT_STYLE, anim: 'fade' } }])).toBe(false);
    expect(hasMovingText([{ ...base, text: 'Hi', style: { ...DEFAULT_TEXT_STYLE, anim: 'pulse' } }])).toBe(true);
  });
});
